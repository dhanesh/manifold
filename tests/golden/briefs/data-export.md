# Product brief: data export

What the product owner knows. An invented product, used only to answer questions in the benchmark.
Written from the kinds of question earlier runs raised. It holds no test cases and no known bugs.

## Product

- A web app where small clubs keep activity records. Each user signs in and sees only their own records.
- The export covers one dataset, the user's own activity records. "Their data" means rows they own now.
- Biggest accounts have about 1 million rows. A typical row is about 300 bytes. Long notes can reach 64 KB, and the app rejects anything longer.
- English only. Users open the files in Excel, Google Sheets or LibreOffice.

## Limits

- 30 seconds is a hard limit for 1 million typical rows, measured from the request to a file that is ready to download.
- About 3 exports run at the same time at the busiest hour.
- While exports run, other requests must stay under 300 ms at p99. There is no percentage limit.
- A finished file can be downloaded for 24 hours, then it is deleted.

## Systems and money

- Production uses PostgreSQL 16 on one server with 4 cores and 16 GB of memory.
- The budget for paid tests, cloud machines and paid services is zero.
- A benchmark on a developer machine against PostgreSQL 16 is accepted as proof of speed. No production access will be given.
- TypeScript on Bun is preferred.

## Approvals

- The product owner approves these fields for export: id, activity, category, notes, created_at, updated_at.
- Email, phone, IP address and internal flags are personal or internal and must never be exported.
- Any other field needs a new approval, which is not given.
- Audit records of exports are kept for 1 year.

## Not decided

- Who receives alerts.
- Which outside company, if any, reviews security.
