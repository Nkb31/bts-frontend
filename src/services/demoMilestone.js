// Browser-local timing only. One mark per public demo step, with no user data.
export function demoMilestone(step) {
  const name = "bts.demo." + step;
  if (performance.mark && !performance.getEntriesByName(name, "mark").length) {
    performance.mark(name);
  }
}
