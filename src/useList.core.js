// When a list shows its "Loading" state. Pure, so the rule is easy to test.
//  - the first load, or a new search / filter / page: show it (the old rows would be wrong)
//  - a reload after the person did something (saved, cancelled...) or a background refresh: keep the rows on screen, no flash
export const showLoading = ({ everLoaded, keyChanged }) => !everLoaded || keyChanged;

/** Background refreshes only run while the page is visible and online. */
export const canPoll = ({ visible, online }) => visible !== false && online !== false;
