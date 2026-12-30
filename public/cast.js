// Getting the TV view onto a Chromecast, the way the quiz app does it: with the
// browser's own casting. A registered Google Cast app is used instead if the
// server has the ID of one.
const NAMESPACE = 'urn:x-cast:bingo.caller';

export function setUpCast({ button, help, tvUrl, code, castAppId }) {
  let start;
  if (castAppId) {
    window.__onGCastApiAvailable = (ok) => {
      if (!ok) return;
      const { cast, chrome } = window;
      const context = cast.framework.CastContext.getInstance();
      context.setOptions({ receiverApplicationId: castAppId, autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED });
      start = async () => {
        if (!context.getCurrentSession()) await context.requestSession();
        await context.getCurrentSession().sendMessage(NAMESPACE, { code });
      };
    };
    const s = document.createElement('script');
    s.src = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';
    document.head.append(s);
  } else if (window.PresentationRequest && window.isSecureContext) {
    const request = new PresentationRequest([tvUrl]);
    navigator.presentation.defaultRequest = request; // so Chrome's own Cast menu picks it up too
    start = () => request.start();
  }
  button.addEventListener('click', async () => {
    if (!start) {
      help.textContent = window.isSecureContext
        ? 'This browser cannot cast. Use Chrome, or open the address below on the TV.'
        : 'Browsers only allow casting from an https address, and this is not one. Open the TV view in Chrome and choose Cast from its menu, or open the address below on the TV.';
      return;
    }
    try {
      await start();
      help.textContent = 'Casting. Look at the TV!';
    } catch (error) {
      const name = error?.name ?? error;
      if (['NotAllowedError', 'AbortError', 'cancel'].includes(name)) return; // closed the picker
      help.textContent = name === 'NotFoundError'
        ? 'No Chromecast was found that can show this. Check it is on the same wifi, or open the TV view and cast that tab.'
        : 'Casting did not start. Open the TV view and choose Cast from Chrome’s menu instead.';
    }
  });
}
