CenterPoint Finance – Full Product Specification
Version: 1.0
Type: AI Build Specification (PRD + Architecture + Data + API + UX)
1. Product Overview
1.1 Product Name

CenterPoint Finance

1.2 Product Type

Cloud-native financial management and accounting platform, built as a product module within CenterPoint.

1.3 Core Objective

Deliver:

Xero-level simplicity for SMBs

Mid-market capability (multi-entity, approvals, inventory, consolidation)

Enterprise-grade control (audit, governance, workflows)

2. Platform Architecture (MANDATORY)
2.1 Identity & Authentication

Authentication handled ONLY by CenterPoint

Product consumes JWT

JWT MUST include:

user_id

tenant_id

roles[]

role_ids[]

apps[]

2.2 Authorization Model

Product must NOT trust role names

Product MUST map roles → permissions

Tables

Permissions

RolePermissions

UserPermissionOverrides

2.3 Navigation (MANDATORY)

Database-driven navigation ONLY.

Tables

NavigationItems

NavigationItemPermissions

UserNavigationPreferences

Rules

No hardcoded menus

Visibility = permission-based

Supports personalization

2.4 Frontend Architecture (MANDATORY)
Stack

React

Figma Make AI (generation only, not runtime logic)

Architecture Pattern

Read: useAppStore()

Write: actions.*

API layer swappable

Modes

Mock Mode (default)

Real Mode (API)

2.5 Backend Stack

.NET (API)

SQL Server

Modular Monolith

3. Core Modules (INCLUDING ALL DIFFERENTIATORS)
3.1 General Ledger (GL)
Features

Chart of Accounts

Journals

Period management (open/close/lock)

Multi-currency

FX revaluation

Dimensions:

department

cost center

project

entity

Recurring journals

Attachments per transaction

Full audit trail

3.2 Accounts Receivable (AR)
Features

Customers

Quotes → Orders → Invoices

Recurring invoices

Credit notes

Customer statements

Payment links

Collections workflows

Dispute tracking

Dunning automation

Risk scoring

3.3 Accounts Payable (AP) 🚀 DIFFERENTIATOR
Features (MANDATORY)

Purchase Requests

Purchase Orders

Supplier Bills

OCR ingestion

Duplicate detection

2-way & 3-way matching

Approval workflows

Vendor portal

Accrual suggestions

3.4 Banking & Treasury
Features

Bank feeds

Reconciliation workspace

Rule engine

Exception queues

Transfers

Cash forecasting

3.5 Fixed Assets 🚀 DIFFERENTIATOR
Features (MANDATORY)

Asset register

Depreciation books

Multiple methods

Revaluation workflows (REQUIRED)

Impairment

Asset tagging (QR/barcode)

Verification workflows

3.6 Inventory 🚀 DIFFERENTIATOR
Features (MANDATORY)

Multi-location warehouses

Batch / Lot / Serial tracking

Barcode support

Costing methods:

FIFO

Weighted Average

Standard Cost

Stock movements

Cycle counts

Reorder rules

Assemblies / kitting

Landed cost

Inventory valuation

3.7 Projects & Job Costing
Features

Projects/jobs

Time tracking

Cost tracking

Budget vs actual

Profitability

WIP

Milestone billing

3.8 Multi-Entity & Consolidation 🚀 CORE DIFFERENTIATOR
MUST be first-class (NOT add-on)
Features

Multiple entities per tenant

Entity hierarchy

Intercompany:

transactions

recharges

eliminations

Consolidated financial statements

Currency translation

Minority interest

Group dashboards

Group close workflow

3.9 Reporting & Analytics 🚀 DIFFERENTIATOR
Features

Financial reports:

P&L

Balance Sheet

Cash Flow

Drill-down capability

Report builder

Management packs

Forecasting

Scenario modeling

KPI dashboards

Variance analysis

AI insights

3.10 AI Finance Copilot 🚀 DIFFERENTIATOR
Features (MANDATORY)

"Explain this number"

Auto anomaly detection

Natural language queries

Financial insights

Suggested actions

Auto-coding suggestions

3.11 Approvals & Controls 🚀 DIFFERENTIATOR
MUST be global across ALL modules
Features

Configurable workflows

Multi-step approvals

Rules by:

amount

department

entity

Maker-checker enforcement

Segregation of duties

Audit evidence logs

3.12 Client Collaboration 🚀 DIFFERENTIATOR
Features

Client portal

Document sharing

Requests for information (RFI)

Comment threads

External approvals

3.13 Group Close Workspace 🚀 DIFFERENTIATOR
Features

Close checklist

Task tracking

Entity-level status

Sign-off workflows

Issue tracking

3.14 Integrations
Features

Bank feeds

Payment gateways

Payroll providers

CRM integrations

Webhooks

API access

4. Permission System
4.1 Permission Naming

Format:

[module].[resource].[action]
Examples

gl.journal.create

ar.invoice.approve

inventory.adjust

groupfinance.consolidate.run

5. Database Model (HIGH LEVEL)
Core Tables

Tenants

Entities

Users (cache)

Roles (external)

Permissions

RolePermissions

NavigationItems

NavigationItemPermissions

Finance Tables

Accounts

Journals

JournalLines

Customers

Suppliers

Invoices

Bills

Payments

BankTransactions

InventoryItems

InventoryMovements

Assets

Projects

Consolidations

IntercompanyMappings

6. Navigation Structure
Main Sections

Dashboard

Sales

Purchases

Banking

General Ledger

Inventory

Fixed Assets

Projects

Group Finance

Reports

Approvals

Documents

Integrations

Settings

7. API Structure
/api/auth
/api/navigation
/api/permissions
/api/entities
/api/ar
/api/ap
/api/gl
/api/banking
/api/inventory
/api/assets
/api/projects
/api/groupfinance
/api/reports
/api/approvals
/api/integrations
/api/admin
8. Mock Mode (MANDATORY)
Requirements

Full fake dataset

Multi-entity scenarios

Sample approvals

Simulated delays

Error scenarios

9. Non-Functional Requirements
Security

JWT validation only

Tenant isolation REQUIRED

Field-level audit logging

Performance

<2s page loads

Async reporting

Caching layers

Scalability

Modular monolith

Queue processing

Maintainability

Strict layering

Domain separation

Testable services

10. UX Requirements (CRITICAL DIFFERENTIATOR)
Principles

Workspace-driven UI (NOT page-driven)

Action-first design

Inline approvals

Drill-down panels

Exception-focused views

11. Release Phases
Phase 1

GL, AR, AP, Banking

Permissions & navigation

Basic reporting

Phase 2

Inventory

Fixed assets

Projects

Approvals

Phase 3

AI Copilot

Client portal

Advanced reporting

Phase 4

Multi-entity consolidation

Group close

Forecasting

12. Success Criteria

Matches Xero on:

invoicing

reconciliation

reporting

Exceeds Xero on:

multi-entity

inventory

approvals

controls

AI

collaboration

13. Final Instruction to AI Builder

This product is NOT:

a simple accounting system

a CRUD app

a reporting tool

This product IS:

a finance operating system

deeply integrated into CenterPoint

permission-driven

workflow-driven

multi-entity aware

audit-first