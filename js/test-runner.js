const suites = [];

export function suite(name, fn) {
  const tests = [];
  fn({
    test(label, body) { tests.push({ label, body }); },
  });
  suites.push({ name, tests });
}

export function assertEqual(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) {
    throw new Error(`${msg || 'assertEqual'}: expected ${e}, got ${a}`);
  }
}

export function assertClose(actual, expected, epsilon = 1e-6, msg) {
  if (Math.abs(actual - expected) > epsilon) {
    throw new Error(`${msg || 'assertClose'}: expected ${expected} ± ${epsilon}, got ${actual}`);
  }
}

export function assertThrows(fn, msg) {
  let threw = false;
  try { fn(); } catch (_) { threw = true; }
  if (!threw) throw new Error(`${msg || 'assertThrows'}: expected throw`);
}

export async function run(rootEl) {
  let passed = 0;
  let failed = 0;
  const lines = [];
  for (const s of suites) {
    lines.push(`<h2>${s.name}</h2><ul>`);
    for (const t of s.tests) {
      try {
        await t.body();
        passed++;
        lines.push(`<li style="color: #2a6a2a;">✓ ${t.label}</li>`);
      } catch (err) {
        failed++;
        lines.push(`<li style="color: #8a1c1c;">✗ ${t.label} — ${err.message}</li>`);
      }
    }
    lines.push('</ul>');
  }
  rootEl.innerHTML = `
    <h1>Tests: ${passed} passed, ${failed} failed</h1>
    ${lines.join('')}
  `;
  return { passed, failed };
}
