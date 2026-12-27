// The date in Chicago when the site is built. The daily build keeps "what's next" current.
export default () =>
  process.env.BUILD_DATE ||
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());
