// Run before the built module chooses its transport and initializes telemetry.
// A direct link to an art style should work with just this static site.
const beachURL = new URL(window.location.href);
const localFlag = beachURL.searchParams.has('online') ? 'nostats' : 'offline';
if (!beachURL.searchParams.has(localFlag)) {
  beachURL.searchParams.set(localFlag, '');
  window.history.replaceState(window.history.state, '', beachURL);
}
