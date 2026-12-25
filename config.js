const DEPLOYMENT =
  "https://script.google.com/macros/s/AKfycbwX6wteH_ppc5OMjPR83YKa65oh7pC8ouhk65rhz3MBBKwmlS4NV_4gpAc0HEORSsOR/exec";
const API_URL =
  location.hostname === "127.0.0.1" && location.port === "4173"
    ? "/api"
    : DEPLOYMENT;
