// Service worker for Job Tracker extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('Job Tracker installed. Browse to any job portal and click Apply — it logs automatically.');
});
