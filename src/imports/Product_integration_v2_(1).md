# CenterPoint Platform Migration Guide (v2 -- Consolidated)

> **Purpose:** Reusable, step-by-step guide for migrating any SaaS application into the CenterPoint platform. CenterPoint becomes the single source of truth for identity, tenants, roles, billing, subscriptions, and entitlements. The application retains its business logic, feature-level permissions, and tenant-scoped data isolation.
>
> This guide covers both apps with existing subscriptions/billing (which must be removed) and apps that have never implemented subscriptions (which skip those steps).
>
> **Last updated:** 2026-03-16
>
> **v2 changelog:** Consolidated from v1. Removed duplicate code blocks (TenantContext, PermissionService, permission tables, JWT claims, appsettings were each defined 2-3 times). Removed deprecated `product_role` code from TenantContext. Resolved contradiction between 15-minute background sync and 1-hour stale-on-login sync (standardized on 15-minute background timer). Merged the Roles & Permissions Q&A appendix into relevant main sections. Merged webhook subscription registration (14i + 15a) into a single Section 14. Updated Section 13b client migration to reference the full FK cascade strategy.

---

## Table of Contents

1. [Architecture & Ownership Boundary](#1-architecture--ownership-boundary)
2. [JWT Token Contract](#2-jwt-token-contract)
3. [Migration Phases](#3-migration-phases)
4. [Access & Token Flows](#4-access--token-flows)
5. [Configuration Reference](#5-configuration-reference)
6. [Deployment Checklist](#6-deployment-checklist)
7. [Risks & Edge Cases](#7-risks--edge-cases)
8. [Company Roles Integration](#8-company-roles-integration)
9. [Clients Directory Integration](#9-clients-directory-integration)
10. [Webhook Integration](#10-webhook-integration)
11. [Database Indexing & FK Migration](#11-database-indexing--fk-migration)
12. [CenterPoint API Reference](#12-centerpoint-api-reference)
13. [Product Database Navigation Schema](#13-product-database-navigation-schema)

---

## 1. Architecture & Ownership Boundary

### Golden Rule

```
CenterPoint decides WHO the user is and WHICH apps they can access.
The app decides WHAT the user can do inside it.
```

### Architecture Diagram

```
                          CenterPoint Platform
                    +-------------------------------------+
                    |  Identity & Authentication           |
                    |  Tenant Management                   |
                    |  Platform Roles (Admin, AppOwner)     |
                    |  Company Roles (tenant-defined)       |
                    |  Billing & Subscriptions              |
                    |  App Entitlements (apps[] claim)      |
                    |  Token Exchange (product-scoped JWT)  |
                    |  Clients Directory API                |
                    |  JWKS Public Key (RS256)              |
                    +----------------+--------------------+
                                     |
                          Token Exchange Flow
                       POST /api/auth/token-exchange
                     (CenterPoint JWT + target app key)
                                     |
                                     v
                    Product-Scoped JWT (RS256-signed)
                    Claims: sub, tenant_id, role[],
                            role_ids[], apps
                                     |
                    +----------------+--------------------+
                    |         Your Application              |
                    |  +--------------------------------+   |
                    |  |  Frontend (React SPA)           |   |
                    |  |  - Receives product JWT         |   |
                    |  |  - Product token refresh        |   |
                    |  |  - App-owned permission checks  |   |
                    |  +---------------+----------------+   |
                    |                  | Bearer token        |
                    |  +---------------+----------------+   |
                    |  |  Backend (.NET Core API)        |   |
                    |  |  - JWT validation (JWKS)        |   |
                    |  |  - TenantContext (scoped)        |   |
                    |  |  - Entitlement middleware        |   |
                    |  |  - App-owned RBAC (roles->perms)|   |
                    |  |  - Tenant-scoped queries         |   |
                    |  +---------------+----------------+   |
                    |                  | WHERE TenantId = @T |
                    |  +---------------+----------------+   |
                    |  |  SQL Server Database             |   |
                    |  |  - TenantId on ALL tables        |   |
                    |  |  - App-owned permission tables   |   |
                    |  |  - @TenantId on ALL SPs          |   |
                    |  +--------------------------------+   |
                    +--------------------------------------+
```

### Two Role Systems

**1. Platform Roles** (fixed, CenterPoint-internal -- NOT sent to products)

| Role               | Purpose                                                                        |
| ------------------ | ------------------------------------------------------------------------------ |
| `Admin`            | Tenant admin -- manages users, apps, billing in CenterPoint portal (`/portal`) |
| `ApplicationOwner` | Platform owner -- manages all tenants and products (`/saas`)                   |
| `User`             | Default -- regular user with no portal management access (`/`)                 |

**2. Company Roles** (custom, tenant-defined, shared across ALL products)

```
Tenant "Acme Corp":              Tenant "Beta Inc":
+-- ProjectManager               +-- Director
+-- SeniorDeveloper              +-- Analyst
+-- JuniorDeveloper              +-- Associate
+-- QALead                       +-- Intern
+-- Viewer
```

- Created by tenant admins in CenterPoint portal
- **Shared across ALL products** the tenant subscribes to
- **No permissions in CenterPoint** -- just names, display names, descriptions, and stable IDs
- Each product maps these roles to its own permission keys locally
- Users can have **multiple company roles**

### Ownership Table

| Layer                   | Owner       | Examples                                                              |
| ----------------------- | ----------- | --------------------------------------------------------------------- |
| **Identity**            | CenterPoint | User accounts, passwords, MFA                                         |
| **Tenants**             | CenterPoint | Tenant creation, tenant GUIDs                                         |
| **Platform Roles**      | CenterPoint | Admin, ApplicationOwner, User (CenterPoint portal only)               |
| **Company Roles**       | CenterPoint | Tenant-defined: ProjectManager, QALead, etc. (shared across products) |
| **App Entitlements**    | CenterPoint | Which apps a tenant/user can access                                   |
| **Feature Permissions** | Application | clients.view, tasks.assign, billing.manage                            |

**Why apps own permissions:** At 5 apps it's manageable for CenterPoint to manage per-app permissions. At 50 apps with 30+ permissions each, it's an unmanageable nightmare. Apps know their own features.

### How Company Roles Flow to Products

1. Tenant admins create company roles in CenterPoint (e.g., "ProjectManager")
2. Users are assigned one or more company roles
3. CenterPoint emits `role[]` (names) and `role_ids[]` (stable integer IDs) in the product-scoped JWT
4. Products call `GET /api/directory/tenants/{tenantGuid}/company-roles` on startup to sync the role catalog
5. Products map their own permissions to role IDs locally
6. Permission resolution happens **inside the app**, not in CenterPoint

**Why role IDs matter:** Tenant admins may rename "ProjectManager" to "ProgramManager". Mapping permissions to `role_ids` (stable integers) means renames are transparent. Your sync service updates the display name, but the permission FK stays valid.

### What CenterPoint Owns (Before/After)

| Concern              | Before                              | After                                                                      |
| -------------------- | ----------------------------------- | -------------------------------------------------------------------------- |
| **User accounts**    | App's Users table + local CRUD      | CenterPoint creates/edits/deletes. App has read-only user cache.           |
| **Authentication**   | App issues its own JWT              | CenterPoint issues JWT. App validates via JWKS.                            |
| **Passwords & MFA**  | App manages passwords               | CenterPoint manages all credentials. App has zero password logic.          |
| **Company Roles**    | App assigns roles locally           | Tenant admins create in CenterPoint. JWT includes `role[]` + `role_ids[]`. |
| **Tenant creation**  | App onboards tenants                | CenterPoint creates tenants, assigns GUIDs.                                |
| **Subscriptions**    | App manages plans, billing (if any) | CenterPoint manages all billing. App checks entitlement only.              |
| **App entitlements** | N/A                                 | CenterPoint JWT `apps[]` claim determines access.                          |

### What the App Retains

- **Business logic** -- all domain-specific features
- **Data isolation** -- every table and SP uses `TenantId`
- **Feature permissions** -- app defines permission keys, maps company roles to them locally
- **Role-to-permission mapping** -- local `RolePermissions` table keyed on `CenterPointRoleId` (stable, rename-proof)
- **RBAC enforcement** -- `[RequirePermission("clients.create")]` attributes (preferred over `[Authorize(Roles=...)]` for rename resilience)
- **Read-only user cache** -- local Users table synced from CenterPoint on first authentication
- **App-specific settings** -- non-auth system settings

### Tenant Isolation (Three Layers)

| Layer                    | Mechanism                                                                         |
| ------------------------ | --------------------------------------------------------------------------------- |
| **JWT Middleware**       | Extracts `tenant_id` from JWT, stores in `ITenantContext` (scoped per request)    |
| **Repository Pattern**   | Every query includes `WHERE TenantId = @TenantId`, injected from `ITenantContext` |
| **Database Constraints** | `UNIQUE (TenantId, ...)` constraints prevent cross-tenant data leaks              |

---

## 2. JWT Token Contract

### 2a. CenterPoint Platform JWT

Issued on `POST /api/auth/login`. Used within CenterPoint portal only.

```json
{
  "sub": "42",
  "name": "jdoe",
  "email": "jdoe@acme.com",
  "DisplayName": "Jane Doe",
  "TenantId": "7",
  "tenant_id": "7f3c2e41-8c4e-4f9a-ae18-2c5f2f9c0a7a",
  "role": ["Admin", "ProjectManager", "QALead"],
  "permissions": ["dashboard.read", "team.write", "billing.read"],
  "apps": ["inventory", "finance", "clientmanagement"],
  "iss": "CenterPoint",
  "aud": "CenterPointAPI",
  "exp": 1700000000
}
```

> Platform JWT includes BOTH platform roles (`Admin`) and company roles (`ProjectManager`, `QALead`). The `permissions` claim is CenterPoint's own portal permissions -- NOT propagated to product JWTs.

### 2b. Product-Scoped JWT (What Your App Receives)

Issued by `POST /api/auth/token-exchange`. Scoped to a single target app. **Contains only company roles -- no platform roles, no permissions.**

```json
{
  "sub": "42",
  "name": "jdoe",
  "email": "jdoe@acme.com",
  "DisplayName": "Jane Doe",
  "TenantId": "7",
  "tenant_id": "7f3c2e41-8c4e-4f9a-ae18-2c5f2f9c0a7a",
  "role": ["ProjectManager", "QALead"],
  "role_ids": [7, 12],
  "apps": "inventory",
  "source_token": "exchange",
  "iss": "CenterPoint",
  "aud": "inventory-api",
  "exp": 1700000000
}
```

### 2c. Complete Claims Reference

| Claim          | Platform JWT       | Product JWT    | .NET Accessor                         | Type        | Usage                                                                   |
| -------------- | ------------------ | -------------- | ------------------------------------- | ----------- | ----------------------------------------------------------------------- |
| `sub`          | Yes                | Yes            | `FindFirst("sub")`                    | string      | User ID (maps to CenterPointUserId in your local Users table)           |
| `name`         | Yes                | Yes            | `FindFirst("name")`                   | string      | Username                                                                |
| `email`        | Yes                | Yes            | `FindFirst("email")`                  | string      | Email for display / audit                                               |
| `DisplayName`  | Yes                | Yes            | `FindFirst("DisplayName")`            | string      | Display name                                                            |
| `TenantId`     | Yes                | Yes            | `FindFirst("TenantId")`               | int string  | CenterPoint's internal surrogate key (**do NOT use in your DB**)        |
| `tenant_id`    | Yes                | Yes            | `FindFirst("tenant_id")`              | GUID string | **External tenant identifier -- use this for your TenantId column**     |
| `role`         | Platform + Company | Company only   | `FindAll("role")` / `User.IsInRole()` | string[]    | Company roles -- maps to `[Authorize(Roles=...)]` and permission model  |
| `role_ids`     | No                 | Yes            | `FindAll("role_ids")`                 | int[]       | **Stable role IDs** -- use as FK for RolePermissions. Survives renames. |
| `permissions`  | Yes                | No             | -                                     | string[]    | CenterPoint portal permissions only. Never in product JWT               |
| `apps`         | All apps           | Single app     | `FindAll("apps")`                     | string[]    | Entitled app key(s)                                                     |
| `source_token` | No                 | Yes            | `FindFirst("source_token")`           | string      | Token origin: `exchange`, `product_refresh`, `product_refresh_grace`    |
| `iss`          | CenterPoint        | CenterPoint    | -                                     | string      | Issuer                                                                  |
| `aud`          | CenterPointAPI     | `{appKey}-api` | -                                     | string      | Audience                                                                |

> **`role` and `role_ids` are parallel arrays:** `role[0]` corresponds to `role_ids[0]`. Users can have multiple company roles.

> **`product_role` is DEPRECATED.** Previously, CenterPoint supported per-product role overrides via a `product_role` claim (format: `{appKey}:{roleName}`). This has been replaced by company roles. If your app still references `product_role`, migrate to `role[]` and `role_ids[]`.

### 2d. Dual Tenant Identifier System

| Identifier   | Type               | Where Used                   | Your App Should Use |
| ------------ | ------------------ | ---------------------------- | ------------------- |
| `TenantId`   | `INT` (surrogate)  | CenterPoint internal FKs/SPs | **NO**              |
| `TenantGuid` | `UNIQUEIDENTIFIER` | JWT `tenant_id` claim, APIs  | **YES**             |

### 2e. Token Types

| Token                 | Issued By                       | Lifetime         | Storage                | Purpose                              |
| --------------------- | ------------------------------- | ---------------- | ---------------------- | ------------------------------------ |
| CenterPoint JWT       | `POST /api/auth/login`          | Configurable     | CenterPoint SPA memory | CenterPoint portal access            |
| Product-scoped JWT    | `POST /api/auth/token-exchange` | Short (5-15 min) | App memory             | API authorization for your app       |
| Product refresh token | `POST /api/auth/token-exchange` | Long (7-30d)     | sessionStorage         | Silent renewal of product-scoped JWT |

> **.NET Claim Type Mapping:** CenterPoint uses standard short JWT claim names (`sub`, `email`, `name`, `role`). You **must** set `MapInboundClaims = false` to prevent .NET from remapping these to long XML namespace URIs. Also set `RoleClaimType = "role"` and `NameClaimType = "name"` on `TokenValidationParameters`.

---

## 3. Migration Phases

### Progress Tracker

| Phase | Description                                | Status             | Notes |
| ----- | ------------------------------------------ | ------------------ | ----- |
| 1     | Database -- TenantId Isolation             | Not Started        |       |
| 2     | Backend -- JWT Validation & Tenant Context | Not Started        |       |
| 3     | Backend -- Entitlement Middleware          | Not Started        |       |
| 4     | Backend -- User Management (Read-Only)     | Not Started        |       |
| 5     | Backend -- Remove Subscription/Billing     | N/A or Not Started |       |
| 6     | Frontend -- Token Exchange SSO Flow        | Not Started        |       |
| 7     | Frontend -- Product Token Refresh          | Not Started        |       |
| 8     | Frontend -- Read-Only User Directory       | Not Started        |       |
| 9     | Frontend -- App-Owned Permission System    | Not Started        |       |
| 10    | Frontend -- Remove Local Auth & Billing UI | Not Started        |       |

### Architectural Decisions (Answer Before Starting)

| Question                    | Your Answer                                                              |
| --------------------------- | ------------------------------------------------------------------------ |
| `CenterPoint:AppIdentifier` | (e.g., `inventory`, `finance`, `pulse`)                                  |
| TeamManagement stays?       | (Yes/No -- app-owned team assignments, CenterPoint users populate cache) |
| Drop RefreshTokens table?   | (Yes -- CenterPoint owns refresh tokens)                                 |
| Permission model            | App-owned: `{domain}.{action}` capability keys                           |
| Roles                       | (List your CenterPoint role names)                                       |
| Token storage               | `access_token` in memory, `refresh_token` in sessionStorage              |

---

### Phase 1: Database -- TenantId Isolation

**Goal:** Every table gets `TenantId UNIQUEIDENTIFIER NOT NULL`. Every SP gets `@TenantId UNIQUEIDENTIFIER`. All queries filter by it.

> Use `UNIQUEIDENTIFIER` -- maps to `tenant_id` (GUID) from the JWT. Do NOT use `INT`.

```sql
-- Idempotent pattern -- repeat for EVERY table
IF NOT EXISTS (
  SELECT 1 FROM sys.columns
  WHERE object_id = OBJECT_ID('YourTable') AND name = 'TenantId'
)
BEGIN
  ALTER TABLE YourTable
    ADD TenantId UNIQUEIDENTIFIER NOT NULL
    DEFAULT '00000000-0000-0000-0000-000000000001';

  CREATE INDEX IX_YourTable_TenantId ON YourTable(TenantId);
END
```

> **Indexing note:** For tables that also reference `CenterPointClientGuid`, use compound indexes instead. See [Section 11a](#11a-compound-indexing-strategy--tenantid--centerpointclientguid).

Update every SP to accept `@TenantId UNIQUEIDENTIFIER` and filter by it:

```sql
ALTER PROCEDURE sp_GetAllItems @TenantId UNIQUEIDENTIFIER
AS BEGIN SELECT * FROM Items WHERE TenantId = @TenantId; END

ALTER PROCEDURE sp_CreateItem @TenantId UNIQUEIDENTIFIER, @Name NVARCHAR(200)
AS BEGIN INSERT INTO Items (TenantId, Name) VALUES (@TenantId, @Name); END

-- UPDATE/DELETE -- always include TenantId in WHERE clause
ALTER PROCEDURE sp_UpdateItem @ItemId INT, @TenantId UNIQUEIDENTIFIER, @Name NVARCHAR(200)
AS BEGIN UPDATE Items SET Name = @Name WHERE ItemId = @ItemId AND TenantId = @TenantId; END
```

Backfill existing data with a default tenant GUID (replace with real GUID after CenterPoint provisioning):

```sql
UPDATE YourTable SET TenantId = '00000000-0000-0000-0000-000000000001'
WHERE TenantId = '00000000-0000-0000-0000-000000000000';
```

---

### Phase 2: Backend -- JWT Validation & Tenant Context

**Goal:** .NET backend trusts CenterPoint-issued JWTs (validated via JWKS), extracts tenant context per request.

#### 2a. Install packages

```xml
<PackageReference Include="Microsoft.AspNetCore.Authentication.JwtBearer" Version="8.0.x" />
```

#### 2b. Configure JWT validation in Program.cs

```csharp
var centerPointAuthority = builder.Configuration["CenterPoint:Authority"]
    ?? throw new InvalidOperationException("CenterPoint:Authority not configured");
var audience = builder.Configuration["CenterPoint:Audience"]
    ?? throw new InvalidOperationException("CenterPoint:Audience not configured");

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.Authority = centerPointAuthority;
    options.Audience = audience;
    options.RequireHttpsMetadata = !builder.Environment.IsDevelopment();
    options.MapInboundClaims = false; // CRITICAL: prevent XML URI remapping

    var jwksOverride = builder.Configuration["CenterPoint:JWKS:OverrideJwksUri"];
    if (!string.IsNullOrEmpty(jwksOverride))
        options.MetadataAddress = jwksOverride;

    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        ValidateIssuer = true,
        ValidIssuer = centerPointAuthority,
        ValidateAudience = true,
        ValidAudience = audience,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.FromSeconds(30),
        RoleClaimType = "role",
        NameClaimType = "name",
    };

    options.Events = new JwtBearerEvents
    {
        OnAuthenticationFailed = context =>
        {
            var logger = context.HttpContext.RequestServices.GetRequiredService<ILogger<Program>>();
            logger.LogWarning("CenterPoint JWT validation failed: {Error}", context.Exception.Message);
            return Task.CompletedTask;
        },
        OnTokenValidated = context =>
        {
            var logger = context.HttpContext.RequestServices.GetRequiredService<ILogger<Program>>();
            var tenantId = context.Principal?.FindFirst("tenant_id")?.Value ?? "unknown";
            logger.LogDebug("CenterPoint token validated - Tenant: {TenantId}", tenantId);
            return Task.CompletedTask;
        }
    };
});
```

> OIDC discovery auto-retrieves signing keys: `GET {Authority}/.well-known/openid-configuration` -> `jwks_uri` -> cache. Key rotation on CenterPoint is transparent.

#### 2c. ITenantContext / TenantContext

Scoped service that extracts tenant context from JWT claims on every request:

```csharp
public interface ITenantContext
{
    Guid TenantId { get; }              // From tenant_id (GUID) -- use for all DB queries
    string UserId { get; }              // From sub claim
    string Email { get; }
    string DisplayName { get; }
    IReadOnlyList<string> Roles { get; }  // From role[] (company role names)
    IReadOnlyList<int> RoleIds { get; }   // From role_ids[] (stable IDs for permission mapping)
    IReadOnlyList<string> Apps { get; }   // From apps[] claim
}

public class TenantContext : ITenantContext
{
    public Guid TenantId { get; }
    public string UserId { get; }
    public string Email { get; }
    public string DisplayName { get; }
    public IReadOnlyList<string> Roles { get; }
    public IReadOnlyList<int> RoleIds { get; }
    public IReadOnlyList<string> Apps { get; }

    public TenantContext(IHttpContextAccessor httpContextAccessor)
    {
        var user = httpContextAccessor.HttpContext?.User
            ?? throw new InvalidOperationException("No authenticated user");

        var tenantClaim = user.FindFirst("tenant_id")?.Value;
        if (!Guid.TryParse(tenantClaim, out var tid))
            throw new UnauthorizedAccessException("Missing/invalid tenant_id claim");
        TenantId = tid;

        UserId = user.FindFirst("sub")?.Value
              ?? throw new UnauthorizedAccessException("Missing sub claim");
        Email = user.FindFirst("email")?.Value ?? string.Empty;
        DisplayName = user.FindFirst("DisplayName")?.Value ?? string.Empty;
        Roles = user.FindAll("role").Select(c => c.Value).ToList().AsReadOnly();
        RoleIds = user.FindAll("role_ids")
            .Select(c => int.TryParse(c.Value, out var id) ? id : 0)
            .Where(id => id > 0).ToList().AsReadOnly();
        Apps = user.FindAll("apps").Select(c => c.Value).ToList().AsReadOnly();
    }
}
```

Register:

```csharp
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ITenantContext, TenantContext>();
```

#### 2d. Update repositories to inject ITenantContext

```csharp
public class ItemRepository : IItemRepository
{
    private readonly string _connectionString;
    private readonly ITenantContext _tenantContext;

    public ItemRepository(IConfiguration config, ITenantContext tenantContext)
    {
        _connectionString = config.GetConnectionString("DefaultConnection")!;
        _tenantContext = tenantContext;
    }

    public async Task<IEnumerable<ItemDto>> GetAllAsync()
    {
        using var conn = new SqlConnection(_connectionString);
        return await conn.QueryAsync<ItemDto>(
            "sp_GetAllItems",
            new { TenantId = _tenantContext.TenantId },
            commandType: CommandType.StoredProcedure);
    }
}
```

#### 2e. AuthController

```csharp
[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly ITenantContext _tenantContext;
    private readonly IConfiguration _configuration;

    public AuthController(ITenantContext tenantContext, IConfiguration configuration)
    { _tenantContext = tenantContext; _configuration = configuration; }

    [HttpGet("oidc-config"), AllowAnonymous]
    public ActionResult GetOidcConfig() => Ok(new
    {
        authority = _configuration["CenterPoint:Authority"],
        appIdentifier = _configuration["CenterPoint:AppIdentifier"],
        tokenExchangeUrl = _configuration["CenterPoint:TokenExchangeUrl"],
        productRefreshUrl = _configuration["CenterPoint:ProductRefreshUrl"],
    });

    [HttpGet("me"), Authorize]
    public ActionResult GetCurrentUser() => Ok(new
    {
        userId = _tenantContext.UserId, email = _tenantContext.Email,
        displayName = _tenantContext.DisplayName, tenantId = _tenantContext.TenantId,
        roles = _tenantContext.Roles, roleIds = _tenantContext.RoleIds, apps = _tenantContext.Apps,
    });

    [HttpGet("validate"), Authorize]
    public ActionResult ValidateToken() => Ok(new { valid = true, tenantId = _tenantContext.TenantId });
}
```

---

### Phase 3: Backend -- Entitlement Middleware

**Goal:** Verify `apps[]` claim includes your app's identifier. If not, return 403 `APP_NOT_ENTITLED`.

```csharp
public class AppEntitlementMiddleware
{
    private readonly RequestDelegate _next;
    private readonly string _appIdentifier;
    private readonly ILogger<AppEntitlementMiddleware> _logger;

    public AppEntitlementMiddleware(RequestDelegate next, IConfiguration configuration,
        ILogger<AppEntitlementMiddleware> logger)
    {
        _next = next;
        _appIdentifier = configuration["CenterPoint:AppIdentifier"]
            ?? throw new InvalidOperationException("CenterPoint:AppIdentifier not configured");
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        if (context.User.Identity?.IsAuthenticated != true) { await _next(context); return; }

        var path = context.Request.Path.Value?.ToLowerInvariant() ?? "";
        if (path.StartsWith("/swagger") || path.StartsWith("/health") ||
            path == "/api" || path.EndsWith("/oidc-config"))
        { await _next(context); return; }

        var appsClaims = context.User.FindAll("apps").Select(c => c.Value).ToList();
        if (!appsClaims.Contains(_appIdentifier, StringComparer.OrdinalIgnoreCase))
        {
            _logger.LogWarning("Tenant not entitled to app '{App}'", _appIdentifier);
            context.Response.StatusCode = 403;
            await context.Response.WriteAsJsonAsync(new {
                error = "APP_NOT_ENTITLED",
                message = $"Your account is not entitled to use '{_appIdentifier}'."
            });
            return;
        }
        await _next(context);
    }
}
```

**Pipeline order in Program.cs:**

```csharp
app.UseAuthentication();       // 1. Validate JWT (via JWKS)
app.UseAppEntitlement();       // 2. Check apps[] claim
app.UseAuthorization();        // 3. Check [Authorize(Roles=...)]
app.MapControllers();
```

---

### Phase 4: Backend -- User Management (Read-Only)

**Goal:** Users are managed by CenterPoint. Your UsersController becomes read-only.

**Before:** POST, PUT, DELETE, PATCH, bulk ops on `/api/users`
**After:** GET only on `/api/users` and `/api/users/{id}`

**User sync strategy:** When a CenterPoint user authenticates for the first time, `/auth/me` upserts their identity into your local Users table (read-only cache for display, audit, FK relationships). CenterPoint is always the authoritative source.

**Remove from backend:** Password hashers, user create/update/delete, password reset, bulk operations, local registration.

---

### Phase 5: Backend -- Remove Subscription/Billing (if applicable)

> **Skip** if your app has never implemented subscriptions or billing.

Remove subscription tables, payment integrations, billing controllers, plan-gating middleware. Replace with `AppEntitlementMiddleware` from Phase 3. CenterPoint's `apps[]` claim replaces plan-based access.

---

### Phase 6: Frontend -- Token Exchange SSO Flow

**Goal:** Users authenticate via CenterPoint. Token exchange provides a product-scoped JWT. Your app never handles passwords.

> CenterPoint uses a custom **token exchange** flow, NOT standard OIDC Authorization Code + PKCE.

#### Flow

```
1. User logs into CenterPoint (password, MFA, invite)
2. User has CenterPoint JWT, sees product list (filtered by apps[] entitlement)
3. User clicks your app
4. CenterPoint calls: POST /api/auth/token-exchange
     Body: { accessToken: "<CenterPoint JWT>", targetApp: "yourapp" }
5. Returns: { accessToken, refreshToken, expiresIn, scope, tenantId }
6. Redirects to: https://yourapp.com/auth/callback?token=...&refresh=...&expires=900
7. App stores token, calls GET /api/auth/me, starts refresh scheduler
```

#### CenterPoint configuration module

```typescript
export interface CenterPointConfig {
  authority: string;
  appIdentifier: string;
  tokenExchangeUrl: string;
  productRefreshUrl: string;
}

export async function getCenterPointConfig(): Promise<CenterPointConfig> {
  if (apiConfig.useRealApi) {
    const response = await fetch("/api/auth/oidc-config");
    return response.json();
  }
  return {
    authority: "https://centerpoint.yourplatform.com",
    appIdentifier: "yourapp",
    tokenExchangeUrl:
      "https://centerpoint.yourplatform.com/api/auth/token-exchange",
    productRefreshUrl:
      "https://centerpoint.yourplatform.com/api/auth/product-token/refresh",
  };
}
```

#### Token intake route

```typescript
// Route: /auth/callback?token=<product_jwt>&refresh=<refresh_token>&expires=<seconds>
function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const token = searchParams.get("token");
    const refresh = searchParams.get("refresh");
    const expires = parseInt(searchParams.get("expires") || "900", 10);

    if (token) {
      appStore.setProductToken(token);
      if (refresh) appStore.setRefreshToken(refresh);
      appStore.setTokenExpiresAt(Date.now() + expires * 1000);
      startProductTokenRefreshScheduler(expires);
      api.auth.getMe().then((user) => {
        appStore.setCurrentUser(user);
        navigate("/", { replace: true });
      });
    } else { navigate("/login", { replace: true }); }
  }, []);

  return <LoadingSpinner />;
}
```

#### Dual-mode login & logout

```typescript
// Login: real mode shows "Sign in with CenterPoint", mock mode shows local form
// Logout:
const logout = async () => {
  cancelProductTokenRefresh();
  appStore.clearAuth();
  if (apiConfig.useRealApi) {
    window.location.href = `${centerPointConfig.authority}/`;
  } else {
    navigate("/login");
  }
};
```

---

### Phase 7: Frontend -- Product Token Refresh

**Goal:** Product-scoped JWTs are short-lived (5-15 min). Silently refresh using the product refresh token.

**Two-layer strategy:**

#### Layer 1: Proactive Refresh Scheduler

Fires at **75% of token lifetime** to renew before expiry:

```typescript
let _refreshTimer: ReturnType<typeof setTimeout> | null = null;

export function startProductTokenRefreshScheduler(
  expiresInSeconds: number,
): void {
  cancelProductTokenRefresh();
  const refreshAtMs = Math.max(
    expiresInSeconds * 0.75 * 1000,
    (expiresInSeconds - 10) * 1000,
  );

  _refreshTimer = setTimeout(async () => {
    try {
      const rt = appStore.refreshToken;
      if (!rt) return;
      const tokens = await refreshProductToken(rt);
      appStore.setProductToken(tokens.accessToken);
      if (tokens.refreshToken)
        appStore.setRefreshToken(tokens.refreshToken);
      appStore.setTokenExpiresAt(
        Date.now() + tokens.expiresIn * 1000,
      );
      startProductTokenRefreshScheduler(tokens.expiresIn);
    } catch (error) {
      console.warn(
        "Proactive product token refresh failed:",
        error,
      );
    }
  }, refreshAtMs);
}

export function cancelProductTokenRefresh(): void {
  if (_refreshTimer) {
    clearTimeout(_refreshTimer);
    _refreshTimer = null;
  }
}
```

#### Layer 2: Reactive 401 Interceptor

```typescript
if (response.status === 401) {
  const rt = appStore.refreshToken;
  if (rt && apiConfig.useRealApi) {
    try {
      const tokens = await refreshProductToken(rt);
      appStore.setProductToken(tokens.accessToken);
      if (tokens.refreshToken)
        appStore.setRefreshToken(tokens.refreshToken);
      // Retry original request with new token
      const retryResponse = await fetch(url, {
        ...originalOptions,
        headers: {
          ...headers,
          Authorization: `Bearer ${tokens.accessToken}`,
        },
      });
      if (retryResponse.ok)
        return successResponse(await retryResponse.json());
    } catch {
      /* fall through to logout */
    }
  }
  appStore.clearAuth();
  return errorResponse("UNAUTHORIZED", "Session expired");
}
```

#### Concurrent Refresh Mutex

```typescript
let _refreshPromise: Promise<ProductTokenResponse> | null =
  null;

export async function refreshProductToken(
  refreshToken: string,
): Promise<ProductTokenResponse> {
  if (_refreshPromise) return _refreshPromise;
  _refreshPromise = _doRefresh(refreshToken).finally(() => {
    _refreshPromise = null;
  });
  return _refreshPromise;
}

async function _doRefresh(
  refreshToken: string,
): Promise<ProductTokenResponse> {
  const config = await getCenterPointConfig();
  const response = await fetch(config.productRefreshUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      refreshToken,
      productKey: config.appIdentifier,
    }),
  });
  if (!response.ok)
    throw new Error(
      `Product token refresh failed: ${response.status}`,
    );
  return response.json();
}
```

#### Page Reload Recovery

```typescript
// App.tsx -- on mount
if (apiConfig.useRealApi) {
  const rt = appStore.refreshToken;
  const expiresAt = appStore.tokenExpiresAt;
  if (rt && expiresAt) {
    const remainingSeconds = Math.floor(
      (expiresAt - Date.now()) / 1000,
    );
    startProductTokenRefreshScheduler(
      remainingSeconds <= 0 ? 0 : remainingSeconds,
    );
  }
}
```

**Token Storage:**

| Value                  | Storage                | Why                                          |
| ---------------------- | ---------------------- | -------------------------------------------- |
| Product `access_token` | appStore (memory only) | Sent as Bearer token on every API call       |
| `refresh_token`        | **sessionStorage**     | Cleared when tab closes. Never localStorage. |
| `tokenExpiresAt`       | **sessionStorage**     | Needed for reload recovery scheduling        |

---

### Phase 8: Frontend -- Read-Only User Directory

**Goal:** Admin panel's Users tab becomes read-only.

**Remove:** "Add User" button, create/edit dialogs, password change/reset, bulk operations, selection checkboxes, per-row action buttons, `usePasswordManagement` hook, user mutation methods.

**Add:** "CenterPoint Managed" badge, info banner, "Open CenterPoint" link, "You" badge for current user, read-only table.

---

### Phase 9: Frontend -- App-Owned Permission System

**Goal:** Define feature-level permissions and map CenterPoint roles to them locally.

> **Key boundary:** CenterPoint never needs to know about `clients.view` or `tasks.assign`. Those are your app's concern.

#### Permission Key Format

```
{domain}.{action}
```

Examples: `clients.view`, `clients.create`, `tasks.assign`, `billing.manage`, `reports.export`

#### Database Structure

```sql
-- Synced from CenterPoint -- the company role catalog
CREATE TABLE CenterPointRoles (
    CenterPointRoleId   INT NOT NULL PRIMARY KEY,  -- From CenterPoint's roleId (stable)
    RoleName            NVARCHAR(100) NOT NULL,     -- Synced, may change on rename
    DisplayName         NVARCHAR(200) NOT NULL,
    Description         NVARCHAR(500) NULL,
    IsActive            BIT NOT NULL DEFAULT 1,
    LastSyncedAt        DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);

-- Permission registry (what permissions exist in your app)
CREATE TABLE Permissions (
    PermissionId    INT IDENTITY(1,1) PRIMARY KEY,
    PermissionKey   NVARCHAR(100) NOT NULL UNIQUE,  -- e.g. "clients.view"
    DisplayName     NVARCHAR(200) NOT NULL,
    Description     NVARCHAR(500) NULL,
    Category        NVARCHAR(50) NULL,               -- e.g. "Clients", "Tasks"
    TenantId        UNIQUEIDENTIFIER NOT NULL
);

-- Maps CenterPoint roles to your permissions (tenant-scoped)
-- KEY: uses CenterPointRoleId (stable integer), NOT RoleName
CREATE TABLE RolePermissions (
    RolePermissionId    INT IDENTITY(1,1) PRIMARY KEY,
    CenterPointRoleId   INT NOT NULL REFERENCES CenterPointRoles(CenterPointRoleId),
    PermissionKey       NVARCHAR(100) NOT NULL,
    TenantId            UNIQUEIDENTIFIER NOT NULL,
    UNIQUE (TenantId, CenterPointRoleId, PermissionKey)
);

-- Optional: per-user overrides (grant or deny specific permissions)
CREATE TABLE UserPermissionOverrides (
    OverrideId        INT IDENTITY(1,1) PRIMARY KEY,
    CenterPointUserId NVARCHAR(50) NOT NULL,
    PermissionKey     NVARCHAR(100) NOT NULL,
    Allowed           BIT NOT NULL,                  -- 1 = grant, 0 = deny
    TenantId          UNIQUEIDENTIFIER NOT NULL,
    UNIQUE (TenantId, CenterPointUserId, PermissionKey)
);
```

#### Backend Permission Service

```csharp
public interface IAppPermissionService
{
    Task<HashSet<string>> ResolvePermissionsAsync();
    Task<bool> HasPermissionAsync(string permissionKey);
}

public class AppPermissionService : IAppPermissionService
{
    private readonly ITenantContext _tenantContext;
    private readonly IAppPermissionRepository _permissionRepo;
    private readonly IMemoryCache _cache;
    private HashSet<string>? _resolved;

    public AppPermissionService(ITenantContext tenantContext,
        IAppPermissionRepository permissionRepo, IMemoryCache cache)
    { _tenantContext = tenantContext; _permissionRepo = permissionRepo; _cache = cache; }

    public async Task<HashSet<string>> ResolvePermissionsAsync()
    {
        if (_resolved != null) return _resolved;

        var cacheKey = $"perms:{_tenantContext.TenantId}:{_tenantContext.UserId}";
        _resolved = await _cache.GetOrCreateAsync(cacheKey, async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
            var allPerms = new HashSet<string>();

            foreach (var roleId in _tenantContext.RoleIds)
            {
                var rolePerms = await _permissionRepo.GetPermissionsForCenterPointRoleAsync(
                    _tenantContext.TenantId, roleId);
                if (rolePerms.Contains("*"))
                {
                    var all = await _permissionRepo.GetAllPermissionKeysAsync(_tenantContext.TenantId);
                    return all.ToHashSet();
                }
                allPerms.UnionWith(rolePerms);
            }

            var overrides = await _permissionRepo.GetUserOverridesAsync(
                _tenantContext.TenantId, _tenantContext.UserId);
            foreach (var ov in overrides)
            {
                if (ov.Allowed) allPerms.Add(ov.PermissionKey);
                else allPerms.Remove(ov.PermissionKey);
            }
            return allPerms;
        });
        return _resolved!;
    }

    public async Task<bool> HasPermissionAsync(string permissionKey)
    {
        var perms = await ResolvePermissionsAsync();
        return perms.Contains(permissionKey);
    }
}
```

Register: `builder.Services.AddScoped<IAppPermissionService, AppPermissionService>(); builder.Services.AddMemoryCache();`

#### [RequirePermission] Authorization Attribute

```csharp
[AttributeUsage(AttributeTargets.Method | AttributeTargets.Class)]
public class RequirePermissionAttribute : TypeFilterAttribute
{
    public RequirePermissionAttribute(string permissionKey)
        : base(typeof(RequirePermissionFilter)) { Arguments = new object[] { permissionKey }; }
}

public class RequirePermissionFilter : IAsyncAuthorizationFilter
{
    private readonly string _permissionKey;
    private readonly IAppPermissionService _permissionService;

    public RequirePermissionFilter(string permissionKey, IAppPermissionService permissionService)
    { _permissionKey = permissionKey; _permissionService = permissionService; }

    public async Task OnAuthorizationAsync(AuthorizationFilterContext context)
    {
        if (!await _permissionService.HasPermissionAsync(_permissionKey))
            context.Result = new ForbidResult();
    }
}

// Usage:
// [RequirePermission("clients.create")]
// public async Task<ActionResult> CreateClient(CreateClientDto dto) { ... }
```

#### Frontend Permission Helper

```typescript
let _permissionSet: Set<string> = new Set();

export function setPermissions(permissions: string[]): void {
  _permissionSet = new Set(permissions);
}
export function hasPermission(key: string): boolean {
  return _permissionSet.has(key);
}
export function hasAnyPermission(...keys: string[]): boolean {
  return keys.some((k) => _permissionSet.has(k));
}
export function hasAllPermissions(...keys: string[]): boolean {
  return keys.every((k) => _permissionSet.has(k));
}

// Load after login:
// const permsResponse = await api.permissions.resolve(); // GET /api/permissions/me
// setPermissions(permsResponse.permissions);

// Usage in JSX:
// {hasPermission("clients.create") && <CreateClientButton />}
```

#### Permission Resolution Flow (End-to-End)

```
[STARTUP] App syncs company roles from CenterPoint:
  -> GET /api/directory/tenants/{tenantGuid}/company-roles (every 15 min)
  -> Upsert into local CenterPointRoles table (PK: CenterPointRoleId)
  -> App admin maps permissions to each role via admin UI

[PER-REQUEST] User navigates to your app:
  -> CenterPoint token exchange issues product-scoped JWT
  -> JWT contains: role[], role_ids[]
  -> Backend validates JWT (JWKS), checks entitlement (apps[])
  -> GET /api/permissions/me resolves:
       role_ids[] -> RolePermissions table -> union all permissions
       -> apply UserPermissionOverrides -> return HashSet<string>
  -> Frontend stores in memory, uses hasPermission("key") for guards
```

---

### Phase 10: Frontend -- Remove Local Auth & Billing UI

> **Skip** billing part if your app never had billing.

**Remove (in real API mode):** Login form, registration, "Forgot password", subscription management, plan selection, payment, invoice/billing pages, trial warnings.

**Keep:** Mock-mode login form, `[Authorize(Roles=...)]` guards, `[RequirePermission()]` guards.

---

## 4. Access & Token Flows

### Initial Authentication (Token Exchange)

```
User visits CenterPoint portal
  -> Logs in (password, MFA, invite acceptance)
  -> CenterPoint issues platform JWT
  -> User sees product list (filtered by apps[] entitlement)
  -> User clicks your app
  -> CenterPoint calls POST /api/auth/token-exchange
  -> CenterPoint responds with product-scoped JWT + refresh token
       (Product JWT contains: role[] = company roles only, role_ids[] = stable IDs)
  -> Redirects user to: https://yourapp.com/auth/callback?token=...&refresh=...&expires=900
  -> App receives token, calls GET /api/auth/me, loads user context
  -> App calls GET /api/permissions/me, resolves permissions
  -> App renders dashboard with permission-gated UI
```

### API Request Flow

```
App makes API call with Authorization: Bearer {product_jwt}
  -> JWT middleware validates token (RS256, expiry, issuer, audience)
  -> AppEntitlementMiddleware checks apps[] contains "yourapp"
  -> [Authorize(Roles=...)] checks role (if used)
  -> [RequirePermission("...")] checks permission (if used)
  -> Repository uses ITenantContext.TenantId: WHERE TenantId = @TenantId
```

### Product Token Refresh Flow

```
[Proactive -- on timer at 75% lifetime]
  POST /api/auth/product-token/refresh -> new JWT + rotated refresh token
  -> Update store, schedule next refresh

[Reactive -- on 401]
  refreshProductToken() with mutex -> retry original request or logout
```

---

## 5. Configuration Reference

### Backend -- appsettings.json (Complete)

```json
{
  "CenterPoint": {
    "Authority": "https://centerpoint.yourplatform.com",
    "Audience": "yourapp-api",
    "AppIdentifier": "yourapp",
    "TenantGuid": "7f3c2e41-8c4e-4f9a-ae18-2c5f2f9c0a7a",
    "ApiKey": "YOUR_API_KEY_HERE",
    "RequireHttpsMetadata": true,
    "TokenExchangeUrl": "https://centerpoint.yourplatform.com/api/auth/token-exchange",
    "ProductRefreshUrl": "https://centerpoint.yourplatform.com/api/auth/product-token/refresh",
    "JWKS": { "OverrideJwksUri": null },
    "TokenValidation": { "ClockSkewSeconds": 30 },
    "RoleSyncIntervalMinutes": 15,
    "ClientSyncIntervalMinutes": 5,
    "Webhook": {
      "ReceiverUrl": "https://yourapp.com/webhooks/centerpoint",
      "SubscriptionId": "",
      "SigningSecret": "-- stored in secret manager, NOT here --"
    }
  },
  "CorsSettings": {
    "AllowedOrigins": [
      "https://yourapp.com",
      "https://centerpoint.yourplatform.com"
    ]
  }
}
```

### Frontend -- CenterPoint Config

Frontend fetches config from `GET /api/auth/oidc-config` (public). Zero hardcoded CenterPoint URLs. Mock mode uses defaults (see Phase 6).

---

## 6. Deployment Checklist

### CenterPoint Admin Portal

- [ ] App registered as a Product in CenterPoint
- [ ] Product key matches `CenterPoint:AppIdentifier`
- [ ] Tenant has active subscription including your app
- [ ] Users assigned to the product
- [ ] Users have company roles assigned
- [ ] Company roles appear in `GET /api/directory/tenants/{tenantGuid}/company-roles`

### Backend

- [ ] `appsettings.json` fully configured (Authority, Audience, AppIdentifier, URLs)
- [ ] CORS includes CenterPoint domain and frontend domain
- [ ] SQL migrations run (TenantId on all tables, CenterPointRoles, permission tables)
- [ ] Role sync service running (`CenterPointRoleSyncService`)
- [ ] Permissions mapped to each company role via admin UI
- [ ] Default tenant GUID replaced with real CenterPoint-issued TenantGuid
- [ ] Legacy auth services removed/archived
- [ ] `/.well-known/jwks.json` reachable from backend

### Frontend

- [ ] `/auth/callback` route in router
- [ ] Mock mode works for local development
- [ ] Full flow tested: CenterPoint portal -> click product -> token exchange -> app loads
- [ ] `GET /api/permissions/me` returns correct permissions per role
- [ ] Product token refresh works (wait for expiry, verify silent refresh)
- [ ] Logout redirects to CenterPoint portal
- [ ] 403 `APP_NOT_ENTITLED` handled correctly

---

## 7. Risks & Edge Cases

| Risk                                | Mitigation                                                                                         |
| ----------------------------------- | -------------------------------------------------------------------------------------------------- |
| **CenterPoint downtime**            | JWKS keys cached. Existing tokens continue to validate. Refresh/login fail until recovery.         |
| **Product token refresh race**      | Mutex pattern (`_refreshPromise`) -- one in-flight request, all callers share result.              |
| **Refresh token expiry**            | Idle > 7-30d = logged out on next action. 401 interceptor handles gracefully.                      |
| **Clock skew**                      | Backend allows 30s. Proactive refresh fires at 75% lifetime, well before expiry.                   |
| **Tab close loses refresh token**   | By design. sessionStorage is tab-scoped. Re-auth via CenterPoint (instant if session active).      |
| **Multiple tabs**                   | Each tab has its own refresh token. Independent refresh.                                           |
| **Token rotation**                  | CenterPoint rotates refresh tokens on each use. Mutex prevents double-rotation.                    |
| **Development without CenterPoint** | Mock-mode login with demo accounts. `apiConfig.useRealApi` flag.                                   |
| **Existing data backfill**          | Migration uses default tenant GUID. UPDATE to real TenantGuid after provisioning.                  |
| **Role mapping (stable IDs)**       | Map to `CenterPointRoleId` from `role_ids[]`, NOT names. Renames don't break mappings.             |
| **Permission drift**                | Tenant admin customizations are app-local. CenterPoint doesn't know. By design.                    |
| **New company role added**          | Sync detects on next 15-min cycle. Zero permissions until admin maps them (safe default).          |
| **Company role renamed**            | Sync updates name. CenterPointRoleId unchanged. Mappings unaffected. Prefer `[RequirePermission]`. |
| **Company role deactivated**        | Sync sets `IsActive = false`. JWTs stop including it on next exchange/refresh.                     |

---

## 8. Company Roles Integration

### 8a. Get Company Roles (Sync on Startup + Every 15 Minutes)

**Endpoint:** `GET /api/directory/tenants/{tenantGuid}/company-roles`
**Auth:** Bearer JWT or `X-Api-Key`

```http
GET /api/directory/tenants/7f3c2e41-.../company-roles HTTP/1.1
Host: centerpoint.yourplatform.com
Authorization: Bearer <product_jwt>
```

**Response (200):**

```json
{
  "success": true,
  "data": [
    { "roleId": 7, "roleName": "ProjectManager", "displayName": "Project Manager",
      "description": "Manages projects and timelines", "isActive": true, "createdDate": "2026-01-15T10:30:00Z" },
    { "roleId": 8, "roleName": "SeniorDeveloper", "displayName": "Senior Developer",
      "description": "Senior technical contributor", "isActive": true, "createdDate": "2026-01-15T10:30:00Z" },
    { "roleId": 11, "roleName": "Viewer", "displayName": "Viewer",
      "description": "Read-only access", "isActive": true, "createdDate": "2026-02-01T09:00:00Z" }
  ]
}
```

> Returns ONLY company roles (tenant-defined). Products never see platform roles.

### 8b. Get Users with Role Assignments

**Endpoint:** `GET /api/directory/tenants/{tenantGuid}/users?productKey=yourapp`

```json
{
  "success": true,
  "data": [
    {
      "userId": 42, "username": "jdoe", "email": "jdoe@acme.com", "displayName": "Jane Doe",
      "isActive": true,
      "roleAssignments": [
        { "roleId": 7, "roleName": "ProjectManager", "displayName": "Project Manager" },
        { "roleId": 10, "roleName": "QALead", "displayName": "QA Lead" }
      ]
    }
  ]
}
```

### 8c. Role Sync Service (.NET)

```csharp
public class CenterPointRoleSyncService : IHostedService, IDisposable
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IConfiguration _config;
    private readonly ILogger<CenterPointRoleSyncService> _logger;
    private Timer? _timer;

    public Task StartAsync(CancellationToken ct)
    {
        _timer = new Timer(SyncRoles, null, TimeSpan.Zero, TimeSpan.FromMinutes(15));
        return Task.CompletedTask;
    }

    private async void SyncRoles(object? state)
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var httpClient = scope.ServiceProvider.GetRequiredService<IHttpClientFactory>()
                .CreateClient("CenterPoint");

            var authority = _config["CenterPoint:Authority"];
            var tenantGuid = _config["CenterPoint:TenantGuid"];
            var request = new HttpRequestMessage(HttpMethod.Get,
                $"{authority}/api/directory/tenants/{tenantGuid}/company-roles");
            request.Headers.Add("X-Api-Key", _config["CenterPoint:ApiKey"]);

            var response = await httpClient.SendAsync(request);
            response.EnsureSuccessStatusCode();

            var result = await response.Content.ReadFromJsonAsync<ApiResponse<List<CompanyRole>>>();
            if (result?.Data == null) return;

            var db = scope.ServiceProvider.GetRequiredService<IDbConnection>();
            foreach (var role in result.Data)
            {
                await db.ExecuteAsync(@"
                    MERGE CenterPointRoles AS target
                    USING (SELECT @RoleId, @RoleName, @DisplayName, @Description, @IsActive)
                        AS source (CenterPointRoleId, RoleName, DisplayName, Description, IsActive)
                    ON target.CenterPointRoleId = source.CenterPointRoleId
                    WHEN MATCHED THEN UPDATE SET RoleName=source.RoleName, DisplayName=source.DisplayName,
                        Description=source.Description, IsActive=source.IsActive, LastSyncedAt=GETUTCDATE()
                    WHEN NOT MATCHED THEN INSERT (CenterPointRoleId, RoleName, DisplayName, Description, IsActive)
                        VALUES (source.CenterPointRoleId, source.RoleName, source.DisplayName,
                                source.Description, source.IsActive);",
                    new { RoleId = role.RoleId, role.RoleName, role.DisplayName, role.Description, role.IsActive });
            }
            _logger.LogInformation("Synced {Count} company roles from CenterPoint", result.Data.Count);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to sync roles. Will retry in 15 minutes.");
        }
    }

    public Task StopAsync(CancellationToken ct) { _timer?.Change(Timeout.Infinite, 0); return Task.CompletedTask; }
    public void Dispose() => _timer?.Dispose();
}

// Register: builder.Services.AddHostedService<CenterPointRoleSyncService>();
```

### 8d. Handling Role Renames

When a tenant admin renames a role (e.g., "ProjectManager" -> "ProgramManager"):

1. Sync service detects the change on the next 15-minute cycle
2. Local `CenterPointRoles.RoleName` updates, `CenterPointRoleId` stays the same
3. `RolePermissions` mapping is unaffected (references stable ID, not name)
4. New JWTs contain the new name but same `role_ids`
5. **`[Authorize(Roles = "ProjectManager")]` will break** -- use `[RequirePermission("...")]` for rename resilience

### 8e. Error Handling

| Status | Meaning                        | Action                                              |
| ------ | ------------------------------ | --------------------------------------------------- |
| 200    | Success                        |                                                     |
| 401    | Invalid/expired JWT or API key | Re-authenticate                                     |
| 404    | Tenant GUID not found          | Check config                                        |
| 500    | Server error                   | Retry with backoff; operate with stale cached roles |

---

## 9. Clients Directory Integration

### 9a. Overview

The Clients Directory is a centralized, tenant-scoped client management system owned by CenterPoint. Products consume client data via API and maintain only product-specific extension data locally.

```
CenterPoint owns:    Client identity, core fields (name, email, country, region), audit trail
Products own:        Product-specific client extensions (keyed on CenterPointClientGuid)
```

- **Single source of truth** -- one client record shared across all products
- **Clients:** Centralized. **Partners:** NOT centralized (product-owned).

### 9b. Write-Back API

- Tenant admins can add clients in CenterPoint portal (`/portal/clients`)
- Products can create/update via API:
  - `POST /api/directory/tenants/{tenantGuid}/clients`
  - `PUT /api/directory/tenants/{tenantGuid}/clients/{clientGuid}`
  - `DELETE /api/directory/tenants/{tenantGuid}/clients/{clientGuid}` (soft-delete)

### 9c. ID Strategy & ClientExtensions

**CenterPointClientGuid (UNIQUEIDENTIFIER)** -- the stable, external-facing client identifier. Products maintain a **ClientExtensions** table keyed on this GUID.

```sql
CREATE TABLE ClientExtensions (
    ExtensionId           INT IDENTITY(1,1) PRIMARY KEY,
    CenterPointClientGuid UNIQUEIDENTIFIER NOT NULL,
    TenantId              UNIQUEIDENTIFIER NOT NULL,
    -- Product-specific fields:
    CreatedAt             DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt             DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UNIQUE (TenantId, CenterPointClientGuid)
);
```

| Product         | Example Extension Fields                                     |
| --------------- | ------------------------------------------------------------ |
| Inventory       | `PreferredWarehouseId`, `ShippingPreference`, `DiscountTier` |
| Finance         | `AccountingCode`, `PaymentTerms`, `CreditLimit`              |
| Project Manager | `AssignedProjectManagerId`, `DefaultBillingRate`, `Tags`     |
| CRM             | `LeadSource`, `SalesStage`, `LastContactDate`                |

### 9d. Migration from Existing Client Tables

If your product already has a `Clients` table with `CompanyId INT` referenced as a FK by other tables, this is a **multi-phase migration**. See [Section 11b](#11b-migrating-companyid-int-to-centerpointclientguid--fk-cascade-strategy) for the complete 6-phase FK cascade strategy.

**Simple case** (no FK dependents -- new product or standalone table):

```sql
EXEC sp_rename 'Clients', 'ClientExtensions';
ALTER TABLE ClientExtensions ADD CenterPointClientGuid UNIQUEIDENTIFIER NULL;
-- Backfill, then make NOT NULL
ALTER TABLE ClientExtensions DROP COLUMN IF EXISTS ClientName, Email, PhoneNumber, Country, Region;
```

### 9e. Sync Strategy

**Webhooks (recommended):** Real-time push delivery. See [Section 10](#10-webhook-integration).

**Polling (startup + disaster recovery):** `GET /clients?modifiedSince=...` for initial full sync and backfill. Recommended: every 5 minutes, or on-demand. Full sync on first startup (omit `modifiedSince`).

### 9f. Soft Deletes

CenterPoint uses `IsDeleted` flag. Default API excludes deleted clients. Pass `includeDeleted=true` to retrieve all. Products should hide deleted clients from active UI but retain historical references.

### 9g. Pagination

```http
GET /api/directory/tenants/{tenantGuid}/clients?page=1&pageSize=50
```

Response includes `pagination: { page, pageSize, totalRecords, totalPages }`.

### 9h. Client API Endpoints

**GET** `/clients` -- List with optional filters: `modifiedSince`, `includeDeleted`, `page`, `pageSize`, `search`, `country`, `region`

**GET** `/clients/{clientGuid}` -- Single client by GUID

**POST** `/clients` -- Create. Required: `clientName`, `country`. Returns 201 with `clientGuid`.

**PUT** `/clients/{clientGuid}` -- Update (partial updates supported)

**DELETE** `/clients/{clientGuid}` -- Soft-delete. `?hard=true` for permanent (admin only, breaks extension references).

**Validation:** `clientName` required (200 max, unique per tenant), `email` optional (valid format), `country` required (100 max).

**Error responses:** 400 (validation), 401 (auth), 404 (not found), 409 (duplicate name), 500 (retry with backoff).

### 9i. Data Ownership Summary

| Data Type          | Owned By    | Stored In                | Accessed Via                   |
| ------------------ | ----------- | ------------------------ | ------------------------------ |
| Client Name/Email  | CenterPoint | CenterPoint.Clients      | GET /api/directory/.../clients |
| Client Country     | CenterPoint | CenterPoint.Clients      | GET /api/directory/.../clients |
| Project Assignment | Product     | Product.ClientExtensions | Product's own DB queries       |
| Discount Tier      | Product     | Product.ClientExtensions | Product's own DB queries       |

---

## 10. Webhook Integration

> **Webhooks supersede polling.** Events are delivered in real time (~1-3 seconds) with automatic retry. Polling remains for initial full sync and disaster-recovery backfills.

### 10a. Event Catalog

| Event                    | Fired When                                       |
| ------------------------ | ------------------------------------------------ |
| `client.created`         | New client added to Clients Directory            |
| `client.updated`         | Client core fields updated                       |
| `client.deleted`         | Client soft-deleted                              |
| `client.restored`        | Soft-deleted client restored                     |
| `role.created`           | New company role created by tenant admin         |
| `role.updated`           | Company role renamed or description changed      |
| `role.deleted`           | Company role deleted                             |
| `user.invited`           | User invited to platform _(UserLicenses sprint)_ |
| `user.deactivated`       | User account deactivated _(UserLicenses sprint)_ |
| `subscription.created`   | Tenant starts new product subscription           |
| `subscription.cancelled` | Tenant cancels product subscription              |

### 10b. Payload Envelope

```json
{
  "id": "3f8a1c2d-7e6b-4a9f-b2c5-1d3e8f7a6b9c",
  "event": "client.created",
  "tenantGuid": "7f3c2e41-8c4e-4f9a-ae18-2c5f2f9c0a7a",
  "occurredAt": "2026-03-16T09:45:00.000Z",
  "sourceProduct": null,
  "data": { ... }
}
```

| Field           | Type        | Description                                                       |
| --------------- | ----------- | ----------------------------------------------------------------- |
| `id`            | UUID        | Stable event ID -- identical across retries. Use for idempotency. |
| `event`         | string      | Event type                                                        |
| `tenantGuid`    | UUID        | Tenant scope                                                      |
| `occurredAt`    | ISO 8601    | When event occurred (NOT delivery time)                           |
| `sourceProduct` | string/null | Product that triggered the event                                  |
| `data`          | object      | Event-specific payload                                            |

### 10c. Event Data Payloads

**`client.created` / `client.updated` / `client.restored`:** Full client object (`clientGuid`, `clientName`, `email`, `phoneNumber`, address fields, `isActive`, `isDeleted`)

**`client.deleted`:** `clientGuid`, `clientName`, `deletedBy`, `deletedAt`

**`role.created` / `role.updated`:** `roleId`, `roleName`, `displayName`, `description`, `isActive`

**`role.deleted`:** `roleId`, `roleName`

**`user.invited`:** `userId`, `email`, `displayName`, `invitedByUserId`, `invitedAt`

**`user.deactivated`:** `userId`, `email`, `displayName`, `deactivatedByUserId`, `deactivatedAt`

**`subscription.created`:** `subscriptionId`, `tenantGuid`, `productKey`, `planName`, `startDate`

**`subscription.cancelled`:** `subscriptionId`, `tenantGuid`, `productKey`, `cancellationReason`, `cancelledAt`, `effectiveEndDate`

### 10d. Signature Verification

CenterPoint signs every delivery with HMAC-SHA256. **Always verify before processing.**

```
Header: X-CenterPoint-Signature: t=1742389500,sha256=abc123def456...
Algorithm: HMAC-SHA256(signing_secret, "{timestamp}.{raw_body}")
Reject if: signature mismatch OR |now - timestamp| > 300 seconds
```

**.NET Implementation:**

```csharp
public static class CenterPointWebhookVerifier
{
    public static (bool IsValid, string? EventType) Verify(
        HttpRequest request, string rawBody, string signingSecret, int toleranceSeconds = 300)
    {
        var sigHeader = request.Headers["X-CenterPoint-Signature"].FirstOrDefault();
        var eventType = request.Headers["X-CenterPoint-Event"].FirstOrDefault();
        if (string.IsNullOrEmpty(sigHeader)) return (false, null);

        var parts = sigHeader.Split(',');
        var tPart = parts.FirstOrDefault(p => p.StartsWith("t="));
        var sha256Part = parts.FirstOrDefault(p => p.StartsWith("sha256="));
        if (tPart == null || sha256Part == null) return (false, null);

        var timestamp = tPart[2..];
        var received = sha256Part[7..];

        if (long.TryParse(timestamp, out var ts))
        {
            if (Math.Abs(DateTimeOffset.UtcNow.ToUnixTimeSeconds() - ts) > toleranceSeconds)
                return (false, eventType);
        }

        var signedPayload = $"{timestamp}.{rawBody}";
        var hash = HMACSHA256.HashData(
            Encoding.UTF8.GetBytes(signingSecret), Encoding.UTF8.GetBytes(signedPayload));
        var expected = Convert.ToHexString(hash).ToLower();

        var isValid = CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(expected), Encoding.UTF8.GetBytes(received));
        return (isValid, eventType);
    }
}
```

**Node.js:** Use `crypto.createHmac('sha256', secret).update(signed).digest('hex')` with `crypto.timingSafeEqual`.

**Python:** Use `hmac.new(secret, signed_payload, hashlib.sha256).hexdigest()` with `hmac.compare_digest`.

### 10e. Subscription Registration -- Complete Lifecycle

#### Three Approaches

**Approach 1: API-Based (Recommended for products)**

Products self-register on startup via `POST /api/webhooks/tenants/{tenantGuid}/subscriptions`.

```
1. Check: Do I already have a subscriptionId stored?
   YES -> Validate existing (GET .../subscriptions/{id})
   NO  -> Register (POST .../subscriptions)
2. Store subscriptionId in config, signingSecret in secret manager (SHOWN ONCE)
3. Full sync (GET /clients, GET /company-roles), then rely on webhooks
```

**Startup Registration Service:**

```csharp
public class WebhookRegistrationService : IHostedService
{
    private readonly IConfiguration _config;
    private readonly IHttpClientFactory _httpFactory;
    private readonly ILogger<WebhookRegistrationService> _logger;

    public async Task StartAsync(CancellationToken ct)
    {
        var existingSubId = _config["CenterPoint:Webhook:SubscriptionId"];
        if (!string.IsNullOrEmpty(existingSubId)) { await ValidateSubscriptionAsync(existingSubId, ct); return; }
        await RegisterSubscriptionAsync(ct);
    }

    private async Task RegisterSubscriptionAsync(CancellationToken ct)
    {
        var client = _httpFactory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Api-Key", _config["CenterPoint:ApiKey"]);

        var response = await client.PostAsJsonAsync(
            $"{_config["CenterPoint:Authority"]}/api/webhooks/tenants/{_config["CenterPoint:TenantGuid"]}/subscriptions",
            new {
                subscriberName = _config["CenterPoint:AppIdentifier"],
                endpointUrl = _config["CenterPoint:Webhook:ReceiverUrl"],
                eventTypes = GetRequiredEventTypes(),
                timeoutSeconds = 30, maxRetryAttempts = 5
            }, ct);

        if (!response.IsSuccessStatusCode) { _logger.LogError("Webhook registration failed"); return; }

        var result = await response.Content.ReadFromJsonAsync<WebhookRegistrationResponse>(cancellationToken: ct);
        // CRITICAL: Store signingSecret immediately -- shown ONCE, never returned again
    }

    private string[] GetRequiredEventTypes() => _config["CenterPoint:AppIdentifier"] switch
    {
        "crm" => new[] { "client.created", "client.updated", "client.deleted", "client.restored",
                         "user.invited", "user.deactivated" },
        "invoicing" => new[] { "client.created", "client.updated", "role.created", "role.updated",
                               "role.deleted", "subscription.created", "subscription.cancelled" },
        "projects" => new[] { "client.created", "client.updated", "client.deleted", "role.created",
                              "role.updated", "role.deleted", "user.invited", "user.deactivated" },
        "helpdesk" => new[] { "client.created", "client.updated", "client.deleted",
                              "user.invited", "user.deactivated" },
        "inventory" => new[] { "client.created", "client.updated", "client.deleted",
                               "subscription.created", "subscription.cancelled" },
        _ => new[] { "client.created", "client.updated" }
    };

    public Task StopAsync(CancellationToken ct) => Task.CompletedTask;
}
```

**Approach 2: CenterPoint Admin Portal UI** -- Tenant admins manage at `/portal/webhooks` (create, edit, test, rotate secret, view delivery log). For custom integrations (Zapier, Slack), not product registration.

**Approach 3: Config-Based Pre-Registration** -- For platform-owned products, seed subscriptions in the database during deployment (SQL INSERT into `WebhookSubscriptions`). Avoids chicken-and-egg problem.

#### Subscription Management API

| Operation        | Endpoint                                    | Notes                                          |
| ---------------- | ------------------------------------------- | ---------------------------------------------- |
| Create           | `POST .../subscriptions`                    | Returns `signingSecret` (shown once)           |
| Update           | `PUT .../subscriptions/{id}`                | Change events, URL, isActive                   |
| Rotate secret    | `POST .../subscriptions/{id}/rotate-secret` | Old secret invalidated immediately             |
| Test             | `POST .../subscriptions/{id}/test`          | Sends `test.ping` event                        |
| Delivery history | `GET .../subscriptions/{id}/deliveries`     | Filter by `eventType`, `success`, `from`, `to` |

### 10f. Idempotency

Your handler must be idempotent -- same event ID processed twice = same result.

```sql
CREATE TABLE ProcessedWebhookEvents (
    EventId     UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
    EventType   NVARCHAR(100)   NOT NULL,
    ProcessedAt DATETIME        NOT NULL DEFAULT GETUTCDATE(),
    TenantId    UNIQUEIDENTIFIER NOT NULL,
    INDEX IX_ProcessedWebhookEvents_ProcessedAt (ProcessedAt)
);
-- Cleanup: DELETE WHERE ProcessedAt < DATEADD(DAY, -7, GETUTCDATE())
```

### 10g. Retry Schedule

| Attempt | Delay After Failure | Cumulative |
| ------- | ------------------- | ---------- |
| 1       | Immediate           | 0          |
| 2       | +5 minutes          | 5 min      |
| 3       | +30 minutes         | 35 min     |
| 4       | +2 hours            | 2h 35m     |
| 5       | +6 hours (final)    | 8h 35m     |

After all attempts fail, delivery is permanently failed. The `X-CenterPoint-Delivery` header contains the stable EventId.

### 10h. Per-Product Handler (CRM Example)

```csharp
[ApiController]
[Route("webhooks/centerpoint")]
public class CenterPointWebhookController : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Receive()
    {
        using var reader = new StreamReader(Request.Body);
        var rawBody = await reader.ReadToEndAsync();

        var (isValid, eventType) = CenterPointWebhookVerifier.Verify(Request, rawBody, signingSecret);
        if (!isValid) return Unauthorized(new { error = "Invalid signature" });

        var payload = JsonSerializer.Deserialize<WebhookEventPayload>(rawBody,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
        if (payload == null) return BadRequest();

        if (await _idempotencyStore.HasProcessedAsync(payload.Id))
            return Ok(new { received = true, skipped = true });

        await (payload.Event switch
        {
            "client.created"   => HandleClientCreatedAsync(payload),
            "client.updated"   => HandleClientUpdatedAsync(payload),
            "client.deleted"   => HandleClientDeletedAsync(payload),
            "client.restored"  => HandleClientRestoredAsync(payload),
            "user.invited"     => HandleUserInvitedAsync(payload),
            "user.deactivated" => HandleUserDeactivatedAsync(payload),
            _                  => Task.CompletedTask
        });

        await _idempotencyStore.MarkProcessedAsync(payload.Id, TimeSpan.FromDays(7));
        return Ok(new { received = true });
    }
}
```

### 10i. Polling vs Webhooks

| Scenario                     | Polling | Webhooks |
| ---------------------------- | ------- | -------- |
| Initial full sync on startup | Yes     | N/A      |
| Incremental updates (normal) | No      | Yes      |
| Disaster recovery (missed)   | Yes     | No       |
| Cross-product data sync      | No      | Yes      |

> **Hybrid (recommended):** Keep a weekly full-sync poll as safety net. Disable after 30 days of stable webhook operation.

---

## 11. Database Indexing & FK Migration

### 11a. Compound Indexing Strategy -- TenantId + CenterPointClientGuid

Phase 1 instructs adding single-column `TenantId` indexes. For tables that **also** reference `CenterPointClientGuid`, use compound indexes instead.

**Rule: TenantId as leading column, CenterPointClientGuid as second column.**

```sql
-- RECOMMENDED: Compound index for client-referencing tables
CREATE INDEX IX_Deals_Tenant_Client ON Deals(TenantId, CenterPointClientGuid);
-- Satisfies: WHERE TenantId = @T (leftmost prefix)
--            WHERE TenantId = @T AND CenterPointClientGuid = @C (full match)

-- DO NOT create separate single-column indexes (redundant, wastes write overhead)
-- DO NOT reverse the order (CenterPointClientGuid, TenantId) -- can't serve TenantId-only queries
```

**Why TenantId first:** Every valid query MUST include TenantId (tenant isolation). A query filtering by ClientGuid alone without TenantId is a bug (data leak). Leftmost prefix matching ensures the compound index serves all valid patterns.

**Covering indexes** for high-frequency queries:

```sql
CREATE INDEX IX_Invoices_Tenant_Client
    ON Invoices(TenantId, CenterPointClientGuid)
    INCLUDE (InvoiceNumber, TotalAmount, Status, DueDate);
```

**ClientExtensions tables** use `UNIQUE (TenantId, CenterPointClientGuid)` -- creates index automatically.

**Index budget per table:** PK (1) + compound tenant/client (1) + 0-2 covering = **2-4 total**.

### 11b. Migrating CompanyId INT to CenterPointClientGuid -- FK Cascade Strategy

When ~30 tables reference `CompanyId`/`ClientId` as a FK, you cannot simply drop the column. Use a phased approach:

**Phase A -- Add GUID to source table:**

```sql
ALTER TABLE Clients ADD CenterPointClientGuid UNIQUEIDENTIFIER NULL;
UPDATE Clients SET CenterPointClientGuid = NEWID() WHERE CenterPointClientGuid IS NULL;
ALTER TABLE Clients ALTER COLUMN CenterPointClientGuid UNIQUEIDENTIFIER NOT NULL;
CREATE UNIQUE INDEX UX_Clients_CenterPointClientGuid ON Clients(CenterPointClientGuid);
```

**Phase B -- Add GUID to every dependent table** (repeat per table):

```sql
ALTER TABLE Invoices ADD CenterPointClientGuid UNIQUEIDENTIFIER NULL;
UPDATE i SET i.CenterPointClientGuid = c.CenterPointClientGuid
FROM Invoices i INNER JOIN Clients c ON i.ClientId = c.ClientId;
ALTER TABLE Invoices ALTER COLUMN CenterPointClientGuid UNIQUEIDENTIFIER NOT NULL;
CREATE INDEX IX_Invoices_Tenant_Client ON Invoices(TenantId, CenterPointClientGuid);
```

**Helper to find all FK dependents:**

```sql
SELECT OBJECT_NAME(fk.parent_object_id) AS DependentTable,
       COL_NAME(fkc.parent_object_id, fkc.parent_column_id) AS FKColumn
FROM sys.foreign_keys fk
INNER JOIN sys.foreign_key_columns fkc ON fk.object_id = fkc.constraint_object_id
WHERE fk.referenced_object_id = OBJECT_ID('Clients');
```

**Phase C -- Dual-read application code** (30-day minimum): Support both identifiers. Mark old methods `[Obsolete]`. Create new SPs using `CenterPointClientGuid`.

**Phase D -- Sync real GUIDs:** Replace temporary `NEWID()` values with CenterPoint-issued GUIDs after client registration. Re-run backfill joins for all dependent tables.

**Phase E -- Drop old FKs and columns** (IRREVERSIBLE -- backup first): Drop FK constraints, then drop `ClientId` columns from all dependent tables.

**Phase F -- Cleanup:** Drop legacy SPs, redundant indexes, `[Obsolete]` methods.

| Phase                   | Duration  | Reversible |
| ----------------------- | --------- | ---------- |
| A -- GUID on Clients    | 1 day     | Yes        |
| B -- GUID on dependents | 2-3 days  | Yes        |
| C -- Dual-read code     | 1-2 weeks | Yes        |
| D -- Sync real GUIDs    | 1 day     | Yes        |
| E -- Drop old FKs       | 1 day     | **NO**     |
| F -- Cleanup            | 1-2 days  | N/A        |

**Handle orphan records** before Phase B's NOT NULL: assign to a sentinel client or delete.

**Do NOT use `ON UPDATE CASCADE`** -- cascading GUID updates across 30 tables creates massive lock contention and risks partial updates on failure.

---

## 12. CenterPoint API Reference

### Endpoints Used by Products

| Endpoint                                                   | Method | Auth          | Purpose                                      |
| ---------------------------------------------------------- | ------ | ------------- | -------------------------------------------- |
| `/.well-known/openid-configuration`                        | GET    | Public        | OIDC-style discovery document                |
| `/.well-known/jwks.json`                                   | GET    | Public        | RSA public key for JWT validation            |
| `/api/auth/token-exchange`                                 | POST   | Bearer        | Exchange platform JWT for product-scoped JWT |
| `/api/auth/product-token/refresh`                          | POST   | None\*        | Refresh a product-scoped JWT                 |
| `/api/directory/tenants/{tenantGuid}/company-roles`        | GET    | Bearer/ApiKey | Sync company roles (startup + 15min)         |
| `/api/directory/tenants/{tenantGuid}/users?productKey=xxx` | GET    | Bearer/ApiKey | Get users assigned to your product           |
| `/api/directory/tenants/{tenantGuid}/users/{userId}`       | GET    | Bearer/ApiKey | Get user details + roles                     |
| `/api/directory/tenants/{tenantGuid}/clients`              | GET    | Bearer/ApiKey | List clients (with filters/pagination)       |
| `/api/directory/tenants/{tenantGuid}/clients/{guid}`       | GET    | Bearer/ApiKey | Get single client                            |
| `/api/directory/tenants/{tenantGuid}/clients`              | POST   | Bearer/ApiKey | Create client                                |
| `/api/directory/tenants/{tenantGuid}/clients/{guid}`       | PUT    | Bearer/ApiKey | Update client                                |
| `/api/directory/tenants/{tenantGuid}/clients/{guid}`       | DELETE | Bearer/ApiKey | Soft-delete client                           |
| `/api/webhooks/tenants/{tenantGuid}/subscriptions`         | GET    | Bearer/ApiKey | List webhook subscriptions                   |
| `/api/webhooks/tenants/{tenantGuid}/subscriptions`         | POST   | Bearer/ApiKey | Register webhook subscription                |
| `/api/webhooks/tenants/{tenantGuid}/subscriptions/{id}`    | PUT    | Bearer/ApiKey | Update subscription                          |
| `/api/webhooks/tenants/{tenantGuid}/subscriptions/{id}`    | DELETE | Bearer/ApiKey | Delete subscription                          |
| `/api/webhooks/.../subscriptions/{id}/rotate-secret`       | POST   | Bearer/ApiKey | Rotate signing secret                        |
| `/api/webhooks/.../subscriptions/{id}/test`                | POST   | Bearer/ApiKey | Send test event                              |
| `/api/webhooks/.../subscriptions/{id}/deliveries`          | GET    | Bearer/ApiKey | Delivery history (filterable)                |

\*Product token refresh uses the refresh token in the body, not a Bearer header.

### Standard Response Format

```json
{ "success": true, "data": { ... }, "error": null }
{ "success": false, "data": null, "error": "Description of what went wrong" }
```

### Error Codes

| Status | Meaning              | Retry?               |
| ------ | -------------------- | -------------------- |
| 200    | Success              |                      |
| 201    | Created              |                      |
| 400    | Validation error     | Fix request, re-send |
| 401    | Invalid/expired auth | Re-authenticate      |
| 403    | Not entitled         | Check entitlements   |
| 404    | Not found            | Check IDs            |
| 409    | Conflict (duplicate) | Fix data, re-send    |
| 500    | Server error         | Exponential backoff  |

## 13. Product Database Navigation Schema

> **Purpose:** Add a product-local, database-driven navigation layer that uses **CenterPoint as the source of identity and company roles**, while allowing each product to decide **what users can see and do inside that product**. This section extends the existing `CenterPointRoles`, `Permissions`, `RolePermissions`, and `UserPermissionOverrides` model already defined in this guide. It does **not** replace or redesign the core CenterPoint ownership model.

### 13a. Why this exists

CenterPoint is the orchestration platform. It owns:

- identity and authentication
- tenant provisioning
- company roles
- product entitlements
- product-scoped JWT issuance

Each product still owns its own:

- feature permissions
- internal authorization rules
- product navigation
- UX structure and menu visibility

That means a product should **not** create its own independent role system for navigation. Instead, it should:

1. receive company roles from CenterPoint via `role[]` and `role_ids[]`
2. map those roles to product permission keys locally
3. map navigation items to the required product permission keys locally
4. return only the navigation items the current user is allowed to see

This keeps the responsibility boundary clean:

```
CenterPoint decides WHO the user is and WHICH product they can enter.
The product decides WHAT the user can access and WHICH navigation items are visible inside that product.
```

### 13b. Design principle

Use the existing role and permission foundation from this guide as the base:

- `Users` remains a **read-only local cache** of CenterPoint users
- `CenterPointRoles` remains the **local synced catalog** of CenterPoint company roles
- `Permissions` remains the registry of product permission keys
- `RolePermissions` remains the mapping between CenterPoint role IDs and product permission keys
- `UserPermissionOverrides` remains the optional user-specific grant/deny layer

To support database-driven navigation, the product only needs to add the navigation-specific tables below.

---

### 13c. Ownership model for navigation

| Concern                    | Owner       | Notes                                                   |
| -------------------------- | ----------- | ------------------------------------------------------- |
| User identity              | CenterPoint | Product consumes via JWT and local read-only cache      |
| Company roles              | CenterPoint | Product syncs to `CenterPointRoles`                     |
| Product permissions        | Product     | Examples: `clients.view`, `jobs.edit`, `reports.export` |
| Role-to-permission mapping | Product     | Uses `CenterPointRoleId` from CenterPoint               |
| Navigation definition      | Product     | Menu labels, routes, grouping, ordering, icons          |
| Navigation visibility      | Product     | Computed from resolved permissions                      |
| Per-user nav preferences   | Product     | Optional local preferences like pinning/collapse        |

---

### 13d. Additional tables required in the product

#### 1. NavigationItems

Stores the product's complete navigation structure.

```sql
CREATE TABLE NavigationItems (
    NavigationItemId         INT IDENTITY(1,1) PRIMARY KEY,
    TenantId                 UNIQUEIDENTIFIER NOT NULL,
    ParentNavigationItemId   INT NULL REFERENCES NavigationItems(NavigationItemId),
    NavKey                   NVARCHAR(100) NOT NULL,             -- stable key, e.g. 'clients', 'reports', 'settings.billing'
    Label                    NVARCHAR(200) NOT NULL,             -- display text
    Route                    NVARCHAR(300) NOT NULL,             -- frontend route
    IconKey                  NVARCHAR(100) NULL,                 -- optional icon reference
    Category                 NVARCHAR(50) NOT NULL DEFAULT 'primary',
    DisplayOrder             INT NOT NULL DEFAULT 0,
    IsVisible                BIT NOT NULL DEFAULT 1,
    IsEnabled                BIT NOT NULL DEFAULT 1,
    IsSystem                 BIT NOT NULL DEFAULT 1,             -- seeded by product vs admin-managed
    CreatedAt                DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt                DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_NavigationItems_Tenant_NavKey UNIQUE (TenantId, NavKey)
);

CREATE INDEX IX_NavigationItems_Tenant_Parent_Order
    ON NavigationItems (TenantId, ParentNavigationItemId, DisplayOrder);
```

**Why it is needed:** The product needs a database source of truth for the menu itself. This allows labels, routes, order, grouping, and feature visibility to be changed without redeploying the frontend.

#### 2. NavigationItemPermissions

Links navigation items to the product permission keys required for visibility.

```sql
CREATE TABLE NavigationItemPermissions (
    NavigationItemPermissionId INT IDENTITY(1,1) PRIMARY KEY,
    TenantId                   UNIQUEIDENTIFIER NOT NULL,
    NavigationItemId           INT NOT NULL REFERENCES NavigationItems(NavigationItemId),
    PermissionKey              NVARCHAR(100) NOT NULL,
    RequirementMode            NVARCHAR(10) NOT NULL DEFAULT 'ANY', -- ANY or ALL
    CreatedAt                  DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_NavItemPermission UNIQUE (TenantId, NavigationItemId, PermissionKey)
);

CREATE INDEX IX_NavigationItemPermissions_Tenant_Item
    ON NavigationItemPermissions (TenantId, NavigationItemId);
```

**Why it is needed:** The product already resolves permissions from CenterPoint roles. This table reuses that result and determines which navigation items should appear.

> Recommended rule: use `PermissionKey` instead of direct role references. That keeps navigation resilient to CenterPoint role renames and keeps the product aligned with the existing permission architecture in Section 9.

#### 3. Optional: NavigationItemEntitlements

Use this only if the product itself has internal modules or edition-style feature flags that affect menu visibility in addition to permissions.

```sql
CREATE TABLE NavigationItemEntitlements (
    NavigationItemEntitlementId INT IDENTITY(1,1) PRIMARY KEY,
    TenantId                    UNIQUEIDENTIFIER NOT NULL,
    NavigationItemId            INT NOT NULL REFERENCES NavigationItems(NavigationItemId),
    EntitlementKey              NVARCHAR(100) NOT NULL,
    CreatedAt                   DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_NavItemEntitlement UNIQUE (TenantId, NavigationItemId, EntitlementKey)
);
```

**Why it is optional:** CenterPoint already decides whether the user can access the product at all through `apps[]`. Some products may also need product-local feature switches such as `advanced_reporting`, `beta_scheduler`, or `warehouse_module`. If not needed, do not add this table.

#### 4. Optional: UserNavigationPreferences

Stores purely UX-level preferences and does not affect authorization.

```sql
CREATE TABLE UserNavigationPreferences (
    UserNavigationPreferenceId INT IDENTITY(1,1) PRIMARY KEY,
    TenantId                   UNIQUEIDENTIFIER NOT NULL,
    CenterPointUserId          NVARCHAR(50) NOT NULL,
    NavigationItemId           INT NOT NULL REFERENCES NavigationItems(NavigationItemId),
    IsPinned                   BIT NOT NULL DEFAULT 0,
    IsHiddenByUser             BIT NOT NULL DEFAULT 0,
    LastUsedAt                 DATETIME2 NULL,
    CreatedAt                  DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt                  DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_UserNavigationPreference UNIQUE (TenantId, CenterPointUserId, NavigationItemId)
);
```

**Why it is optional:** This supports personalization such as pinning or hiding shortcuts, but it must never grant access to unauthorized screens.

#### 5. UserRoles

A read-only local cache of CenterPoint role assignments per user. Required for SQL-level permission resolution in stored procedures, background jobs, and reporting.

```sql
CREATE TABLE UserRoles (
    UserRoleId        INT IDENTITY(1,1) PRIMARY KEY,
    TenantId          UNIQUEIDENTIFIER NOT NULL,
    CenterPointUserId NVARCHAR(50) NOT NULL,
    CenterPointRoleId INT NOT NULL,
    SyncedAt          DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_UserRoles UNIQUE (TenantId, CenterPointUserId, CenterPointRoleId),
    CONSTRAINT FK_UserRoles_Roles FOREIGN KEY (CenterPointRoleId)
        REFERENCES CenterPointRoles(CenterPointRoleId)
);

CREATE INDEX IX_UserRoles_Tenant_User
    ON UserRoles (TenantId, CenterPointUserId);
```

**Why it is required:** The stored procedure in 13g joins `UserRoles` directly to resolve permissions at the SQL level. This table must exist for that pattern to function. It also enables background jobs and reporting queries to resolve permissions without requiring a live JWT.

**Sync strategy:** Three sources keep it current:

1. **On login/token-exchange:** Upsert from JWT `role_ids[]` — cheapest, happens naturally
2. **Webhook:** `role.assigned` / `role.unassigned` events from CenterPoint — real-time
3. **Background timer:** Periodic full pull as a safety net (same 15-minute pattern already in the guide)

---

### 13e. How this fits the existing roles and permissions model

The navigation model should sit on top of the permission model already described earlier in this guide.

#### Existing base from this file

```
CenterPoint JWT (role_ids[])
    -> CenterPointRoles
    -> RolePermissions
    -> UserPermissionOverrides
    -> Resolved permission set for the user
```

#### New navigation layer

```
Resolved permission set
    -> NavigationItemPermissions
    -> NavigationItems
    -> API returns authorized menu only
```

So the full runtime flow becomes:

```
CenterPoint company roles
    -> synced into product as CenterPointRoles
    -> mapped locally to product permissions
    -> permissions resolved per request
    -> navigation filtered from product navigation tables
    -> frontend renders only allowed items
```

This avoids duplicating role logic while still giving each product full control over its internal menu structure.

---

### 13f. Recommended relational model

```
CenterPoint
  Company Roles
      |
      v
Product DB
  CenterPointRoles
      |
      v
  UserRoles (who has which roles — read-only cache)
      |
      v
  RolePermissions ---------> Permissions
      |
      v
  Resolved User Permissions
      |
      v
  NavigationItemPermissions -----> NavigationItems
                                         |
                                         v
                             UserNavigationPreferences (optional)
```

#### Key point

The product should **not** create a separate `ProductRoles` table for navigation. The stable role identity already comes from `CenterPointRoleId`. The product's responsibility starts at permission mapping and ends at navigation filtering.

---

### 13g. Suggested SQL resolution pattern

The simplest implementation is:

1. resolve the user's product permissions
2. select navigation items whose required permissions are satisfied
3. return them ordered for rendering

#### Example stored procedure

```sql
CREATE OR ALTER PROCEDURE sp_GetUserNavigationItems
    @TenantId UNIQUEIDENTIFIER,
    @CenterPointUserId NVARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;

    -- Assumes resolved permissions are available from your existing permission model.
    -- This can come from a temp table, table variable, view, or helper SP.

    DECLARE @ResolvedPermissions TABLE (
        PermissionKey NVARCHAR(100) PRIMARY KEY
    );

    -- Example only: replace with your app's actual permission resolution logic
    INSERT INTO @ResolvedPermissions (PermissionKey)
    SELECT DISTINCT rp.PermissionKey
    FROM UserRoles ur
    INNER JOIN RolePermissions rp
        ON rp.CenterPointRoleId = ur.CenterPointRoleId
       AND rp.TenantId = ur.TenantId
    WHERE ur.TenantId = @TenantId
      AND ur.CenterPointUserId = @CenterPointUserId;

    ;WITH EligibleNav AS (
        SELECT
            ni.NavigationItemId,
            ni.ParentNavigationItemId,
            ni.NavKey,
            ni.Label,
            ni.Route,
            ni.IconKey,
            ni.Category,
            ni.DisplayOrder
        FROM NavigationItems ni
        WHERE ni.TenantId = @TenantId
          AND ni.IsVisible = 1
          AND ni.IsEnabled = 1
          AND (
                NOT EXISTS (
                    SELECT 1
                    FROM NavigationItemPermissions nip
                    WHERE nip.TenantId = ni.TenantId
                      AND nip.NavigationItemId = ni.NavigationItemId
                )
                OR EXISTS (
                    SELECT 1
                    FROM NavigationItemPermissions nip
                    INNER JOIN @ResolvedPermissions rp
                        ON rp.PermissionKey = nip.PermissionKey
                    WHERE nip.TenantId = ni.TenantId
                      AND nip.NavigationItemId = ni.NavigationItemId
                )
              )
    )
    SELECT
        NavigationItemId,
        ParentNavigationItemId,
        NavKey,
        Label,
        Route,
        IconKey,
        Category,
        DisplayOrder
    FROM EligibleNav
    ORDER BY Category, DisplayOrder, Label;
END
```

> If your product already resolves permissions in .NET through `IAppPermissionService`, that is fine too. In that case the backend can resolve permissions first and query navigation items second. The important rule is that navigation visibility must be driven by the same permission model already owned by the product.

---

### 13h. Recommended API contract

The frontend should never hardcode the menu as the source of truth. It should call a product endpoint such as:

```
GET /api/navigation/items
```

Example response:

```json
{
  "success": true,
  "data": [
    {
      "navKey": "dashboard",
      "label": "Dashboard",
      "route": "/dashboard",
      "iconKey": "home",
      "category": "primary",
      "displayOrder": 1,
      "parentNavigationItemId": null
    },
    {
      "navKey": "clients",
      "label": "Clients",
      "route": "/clients",
      "iconKey": "users",
      "category": "primary",
      "displayOrder": 2,
      "parentNavigationItemId": null
    }
  ]
}
```

This endpoint should:

- use the authenticated CenterPoint user context
- resolve permissions from the existing product permission model
- return only authorized navigation items
- never trust the client to decide what should be visible

---

### 13i. Seeding strategy

Recommended approach for a new product:

1. seed `Permissions` with all supported product permission keys
2. sync `CenterPointRoles` from CenterPoint
3. seed or configure `RolePermissions` per tenant
4. seed `NavigationItems` for the product's default menu
5. seed `NavigationItemPermissions` to map each menu item to the relevant permission keys

Example seed data:

```sql
INSERT INTO NavigationItems
    (TenantId, NavKey, Label, Route, IconKey, Category, DisplayOrder)
VALUES
    (@TenantId, 'dashboard', 'Dashboard', '/dashboard', 'home', 'primary', 1),
    (@TenantId, 'clients', 'Clients', '/clients', 'users', 'primary', 2),
    (@TenantId, 'reports', 'Reports', '/reports', 'chart', 'secondary', 10),
    (@TenantId, 'settings', 'Settings', '/settings', 'settings', 'secondary', 99);

INSERT INTO NavigationItemPermissions
    (TenantId, NavigationItemId, PermissionKey)
SELECT @TenantId, ni.NavigationItemId, v.PermissionKey
FROM NavigationItems ni
INNER JOIN (VALUES
    ('clients', 'clients.view'),
    ('reports', 'reports.view'),
    ('settings', 'settings.manage')
) v(NavKey, PermissionKey)
    ON v.NavKey = ni.NavKey
WHERE ni.TenantId = @TenantId;
```

---

### 13j. Why this design is the right fit for CenterPoint products

This design works because it preserves the existing platform boundary:

- CenterPoint remains the source of users, tenants, roles, and app entry entitlement
- each product remains the source of feature permissions and internal UX structure
- navigation becomes a product-local concern driven by permissions, not a separate role system

It also supports the practical needs of isolated products:

- menu changes without frontend redeploy
- tenant-level configuration if different tenants need different nav structures
- permission-based visibility without brittle hardcoded menu logic
- stable mappings even if CenterPoint role names are renamed
- optional per-user navigation preferences without weakening authorization

---

### 13k. Minimum schema delta for an isolated product

If the product already implements the tables from Section 9, the **minimum additional schema** required for database-driven navigation is:

- `UserRoles` (required — enables SQL-level permission resolution for the navigation SP, background jobs, and reporting)
- `NavigationItems`
- `NavigationItemPermissions`

Optional only if needed:

- `NavigationItemEntitlements`
- `UserNavigationPreferences`

That is the smallest isolated addition needed to make full database-driven navigation work while still using CenterPoint as the master source for users and roles.

---

### 13l. Final implementation rule

Do not build a second role system inside the product for navigation.

Use this chain consistently:

```
CenterPoint roles
    -> product permissions
    -> navigation visibility
```

That keeps the design clean, secure, rename-resilient, and fully aligned with the existing architecture in this file.