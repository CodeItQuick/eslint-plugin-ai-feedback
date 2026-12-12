// Fixture for no-copied-helper: https://github.com/GoodwayGroup/lib-hapi-good-tracer/blob/5d46d16ac18fc469a299e8b5dbc33504706a84e8/spec/transform.spec.js#L6 (MIT).
function sleep(ms) {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
}
