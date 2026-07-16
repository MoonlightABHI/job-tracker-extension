# Job Tracker — Chrome Extension

Automatically logs every job you apply to. No manual entry needed.

## Supported Portals (auto-tracking)
Naukri · Monster · Indeed · LinkedIn · Shine · Foundit · Instahyre
TimesJobs · Glassdoor · Wellfound · Internshala · Hirist · IIMJobs

---

## Install in Chrome (2 minutes)

1. Unzip this folder anywhere on your computer
2. Open Chrome and go to: `chrome://extensions/`
3. Turn ON **Developer mode** (toggle in the top-right corner)
4. Click **"Load unpacked"**
5. Select the unzipped `job-tracker-extension` folder
6. Done ✓ — the extension icon appears in your toolbar

---

## How it works

- Browse to any job portal (Naukri, Monster, etc.)
- Open a job listing and click **Apply** / **Easy Apply** / **Apply Now**
- A green toast pops up: "✓ [Role] at [Company] · logged"
- Click the extension icon anytime to see your full ledger

## Tracker features
- Status tracking: Applied → Screening → Interview → Offer → Rejected
- Response rate calculation
- Filter by any status
- "Log manually" button for jobs applied via mobile apps
- Delete any record

## Troubleshooting
- **Toast didn't appear?** The apply button on that portal may use an unusual element. 
  Use "Log manually" in the popup and raise an issue with the portal name.
- **Wrong company/role extracted?** The portal may have updated its HTML structure. 
  You can edit from the popup. We'll update selectors periodically.

---

## Works on mobile apps?

Not automatically — native apps can't be intercepted by browser extensions.
Use the **"Log manually"** button in the popup for those.
