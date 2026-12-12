// Fixture for no-copied-helper: https://github.com/terracotta-education/terracotta/blob/fdaec6812689ccec9546de887f25762f43f1c4cf/src/main/javascript/src/services/participants.service.spec.js#L7 (Apache-2.0).
function mockResponse({ status, ok, text = "" }) {
  return {
    ok,
    status,
    text: () => Promise.resolve(text)
  };
}
