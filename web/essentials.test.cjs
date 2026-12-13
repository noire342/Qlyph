// Run offline with node --test web/essentials.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { gzipSync, gunzipSync } = require('node:zlib');

const assets = join(__dirname, '../android/src/main/assets/beyondcode');
const scripts = [join(assets, 'core.js'), join(assets, 'codec.js'), join(__dirname, 'essentials.js')];
const code = scripts.map(p => readFileSync(p, 'utf8')).join('\n');
const reduce = new Function('pako', code + '\nreturn nyaEssentials;')(
    require(join(assets, 'pako_deflate.min.js')));

// Independent Protobuf fixture encoder, including 64-bit IDs outside JS safe integers.
function uint(value) {
    let v = BigInt.asUintN(64, BigInt(value));
    const bytes = [];
    while (v >= 128n) {
        bytes.push(Number(v & 127n) | 128);
        v >>= 7n;
    }
    return Buffer.from([...bytes, Number(v)]);
}
const concat = (...pieces) => Buffer.concat(pieces);
const scalar = (k, value) => concat(uint(k * 8), uint(value));
function field(k, ...pieces) {
    const data = concat(...pieces.map(x => Buffer.from(x)));
    return concat(uint(k * 8 + 2), uint(data.length), data);
}
const marker = scalar(500, 0);
const source = scalar(1, 9223372036854775806n);
const title = (id) => concat(source, field(2, '/series/' + id), field(3, 'Serie 雪 ' + id));
const point = (id) => concat(field(1, '/episode/' + id), field(2, 'Episodio ' + id), scalar(6, 300 + id));

test('gzip library preserves identities, categories, seasons and progress, excluding private fields', async () => {
    const parent = 8800000000000001234n;
    const manga = concat(title(1), scalar(8, 2), scalar(100, 0));
    const anime = concat(title(2), scalar(507, 0), scalar(503, parent));
    const season = concat(title(3), scalar(502, parent));
    const group = concat(field(1, 'Finiti'), scalar(2, 7), field(101, 'Letture'));
    const history = concat(field(1, '/episode/8'), scalar(2, 1753000000000));
    const secret = 'NEVER_COPY_THIS_STRING';
    const raw = concat(marker,
        field(1, manga, field(17, uint(7)), field(18, secret), field(16, point(5), field(13, secret))),
        field(501, anime, field(6, secret), field(9, secret), field(112, secret)),
        field(501, season, field(16, point(8), field(502, secret)), field(104, history, field(99, secret))),
        field(2, group, field(107, secret)),
        ...[104, 105, 504, 505, 506, 509, 515, 620].map(k => field(k, secret)));
    const expected = concat(marker,
        field(1, manga, scalar(17, 7), field(16, point(5))),
        field(501, anime),
        field(501, season, field(16, point(8)), field(104, history)),
        field(2, group));
    for (const input of [raw, gzipSync(raw)]) {
        const result = await reduce(input);
        assert.deepEqual([result.manga, result.anime, result.categories, result.positions], [1, 2, 1, 2]);
        assert.deepEqual(gunzipSync(result.file), expected);
        assert.deepEqual(gunzipSync((await reduce(result.file)).file), expected);
    }
});

test('budget drops older positions before any titles and keeps the actual last history entry', async () => {
    const history = field(104, field(1, '/episode/6'), scalar(2, 1753000000000));
    const raw = concat(marker, field(501, title(5),
        ...Array.from({length: 100}, (_, i) => field(16, point(i))),
        history, field(104, field(1, '/episode/80'), scalar(2, 1752000000000))), field(1, title(6)));
    const expected = concat(marker, field(501, title(5), field(16, point(6)), history), field(1, title(6)));
    const reduced = await reduce(raw, 180);
    assert.equal(reduced.positions, 1);
    assert.ok(reduced.file.length <= 180);
    assert.deepEqual(gunzipSync(reduced.file), expected);
    assert.equal(await reduce(raw, 25), null);
});

test('legacy conversion and rejection of unrecognized, unsafe and broken archives', async () => {
    const legacy = concat(field(3, title(10)), field(4, field(1, 'Classici')));
    const current = concat(marker, field(501, title(10)), field(502, field(1, 'Classici')));
    assert.deepEqual(gunzipSync((await reduce(legacy)).file), current);
    const credential = key => field(501, source, field(2, key), field(3, 'Test'));
    for (const input of [
        Buffer.from('not a backup'), marker, concat(current, legacy),
        concat(current, field(501, source)), concat(current, Buffer.from([8, 128])),
        concat(current, field(516, '{"records":[{"kind":"book"}]}')),
        credential('https://user:pass@example.invalid/1'), credential('/anime/1?access_token=private'),
        gzipSync(current).subarray(0, -2),
    ]) assert.equal(await reduce(input), null);
});
