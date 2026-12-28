# CARVE implementation tracker

Shared foundation → personal work → delivery → workforce → financial reporting → access controls → integration review. Each workspace uses the shared repository and role-scoped routes. Verify role work in order. Browser checks below cover sampled interactions only.

|Role|Pages and dependencies|Dashboard route|Sidebar and UI|Interactions and data|Desktop|Mobile|Browser checks and follow-up|
|---|---|---|---|---|---|---|---|
|Employee|Attendance, tasks, time, leave, profile, performance|/dashboard/employee|Implemented|Implemented|Verified dashboard|Verified dashboard|Profile, settings, calendar and history opened. Review detailed preferences.|
|Developer|Sprint, assigned work and fixes|/dashboard/developer|Implemented|Implemented|Verified dashboard|Verified dashboard|Sprint overview, fixes and board opened. Move to Done passed.|
|QA Engineer|Verification and defect tracking|/dashboard/qa-engineer|Implemented|Implemented|Verified dashboard|Verified dashboard|Raised a linked defect. Verified the fix and resolution round trip.|
|Team Lead|Workload, approvals and evaluation|/dashboard/team-lead|Implemented|Implemented|Verified dashboard|Verified dashboard|Opened approvals and workload. Saved draft. Checked draft privacy and publication.|
|Manager|Delivery plan, sprint and project control|/dashboard/manager|Implemented|Implemented|Verified dashboard|Verified dashboard|Created board task. Opened project and sprint lists. Verified assignment reaches Developer.|
|Resource Manager|Allocation and staffing|/dashboard/resource-manager|Implemented|Implemented|Verified dashboard|Verified dashboard|Created and confirmed a dated assignment. Opened utilization and bench.|
|Delivery Manager|Portfolio, risk and delivery|/dashboard/delivery-manager|Implemented|Implemented|Verified dashboard|Verified dashboard|Portfolio, risk, effort and milestone routes opened. Added milestone.|
|HR|Employment, leave and requests|/dashboard/hr|Implemented|Implemented|Verified dashboard|Verified dashboard|Created employee in browser. Opened directory and evaluations.|
|Finance Manager|Revenue and compensation|/dashboard/finance-manager|Implemented|Implemented|Verified dashboard|Verified dashboard|Updated a billing record and opened credits and compensation.|
|Vice President|Department analytics|/dashboard/vice-president|Implemented|Implemented|Verified dashboard|Verified dashboard|Confirmed Engineering totals and compensation route denial. Opened matrix and workforce.|
|CEO|Executive comparison and drilldown|/dashboard/ceo|Implemented|Implemented|Verified dashboard|Verified dashboard|Opened department comparison, Engineering drill-down and annual matrix.|
|Admin|Modules and roles|/dashboard/admin|Implemented|Implemented|Verified dashboard|Verified dashboard|Disabled attendance for Employee. Verified sidebar removal and direct URL denial.|

## Decisions for review

- Manager is the existing Project Manager identity. HR and Admin retain their route names. Role selection is a local simulation.
- Keep the existing 1,198-person directory and all saved changes. New projects and demo role assignments migrate once.
- Use the current April–March fiscal year, INR for compensation and USD cents for project fees. Monthly billing overrides apply only to the selected month. Staff credit uses allocation percent of project fees, independent of recognized company revenue. A project is counted once.
- VP scope follows project department and employee department. Cross-department work is credited to the delivery department. These are prototype assumptions.
- Operations use India dates. Assigned QA checks completed work. HR and assigned managers may review pending requests.

## Integration review

Nine domain tests passed. All ten handover scenarios passed against a local production build in isolated browser sessions. The leave scenario was rerun after aligning the assertion with the rendered line break between the balance label and quantity.

|Scenario|Records checked|
|---|---|
|01–02|Manager assignment, Developer delivery, QA defect, fix and resolution|
|03|Leave booking before and after approval, attendance history and bench exclusion|
|04|Task time reaching management|
|05|Draft evaluation visibility and published feedback|
|06 and 09|Onboarding, staffing, roster and workforce totals|
|07|Correction request, updated employee and directory|
|08|Monthly billing reflected in staff credit and VP and CEO totals|
|10|Module restrictions and role preview|

Browser tests use fictional identities and do not alter the user's saved workspace. The access checks model UI behavior only. A future backend must enforce permissions independently. Manual accessibility and export review remain in CHECKLIST.md.
Desktop regression checks covered nine sizes. Team Lead task board and CEO delivery list passed targeted retests after pagination adjustments. All 12 role dashboards were reviewed in light desktop and dark mobile screenshots. The initial role-switching run found overflow in the CEO mobile chart. Its grid now has explicit sizing constraints.
