import vm from 'vm';

const {code, functionName, testCases, token} = JSON.parse(process.env.SUBMISSION);
delete process.env.SUBMISSION;

const result = {passed: 0, total: testCases.length, runtimeMs: 0, error: null, output: '', results: []};
const outputLines = [];
const TEST_TIMEOUT_MS = 2000;
const MAX_ACTUAL_LENGTH = 200;

for (const testCase of testCases) {
  const testResult = {hidden: testCase.hidden !== false, ran: false, passed: false};
  if (!testResult.hidden) {
    testResult.input = testCase.args.map((arg) => JSON.stringify(arg)).join(', ');
    testResult.expected = JSON.stringify(testCase.expected);
  }
  result.results.push(testResult);
}

// Empty context with nothing from outside.
const context = vm.createContext(Object.create(null));

vm.runInContext(`
  globalThis.__logs = [];
  const formatLogValue = (value) => {
    if (typeof value === 'string') return value;
    try {
      const text = JSON.stringify(value);
      return text === undefined ? String(value) : text;
    } catch (e) {
      return String(value); // circular objects
    }
  };
  const print = (...args) => {
    if (__logs.length < 100) {
      __logs.push(args.map(formatLogValue).join(' '));
    }
  };
  globalThis.console = {log: print, error: print, warn: print, info: print};
`, context);

const takeLogs = () => {
  try {
    const readLogs = `
      (() => {
        const text = __logs.join("\\n");
        globalThis.__logs = [];
        return text;
      })()
    `;
    const text = vm.runInContext(readLogs, context, {timeout: 1000});
    return typeof text === 'string' && text.length > 0 ? text.split('\n') : [];
  } catch (e) {
    return [];
  }
};

const finish = () => {
  result.output = outputLines.slice(0, 100).join('\n').slice(0, 10000);
  process.stdout.write(`\n__RESULT_${token}__${JSON.stringify(result)}\n`);
};

try {
  vm.runInContext(`${code}\nglobalThis.__solution = ${functionName};`, context, {timeout: TEST_TIMEOUT_MS});
  outputLines.push(...takeLogs());
} catch (e) {
  outputLines.push(...takeLogs());
  result.error = `Compile error: ${e.message}`;
  finish();
  process.exit(0);
}

// Run examples first so users get feedback before hidden tests.
const visibleTests = [];
const hiddenTests = [];

for (let i = 0; i < testCases.length; i++) {
  if (result.results[i].hidden) {
    hiddenTests.push(i);
  } else {
    visibleTests.push(i);
  }
}

const order = [...visibleTests, ...hiddenTests];

const startTime = Date.now();
for (const i of order) {
  const testCase = testCases[i];
  const testResult = result.results[i];
  context.__args = JSON.stringify(testCase.args);
  testResult.ran = true;
  try {
    const actual = vm.runInContext('JSON.stringify(__solution(...JSON.parse(__args)))', context, {timeout: TEST_TIMEOUT_MS});
    testResult.passed = actual === JSON.stringify(testCase.expected);
    if (testResult.passed) {
      result.passed++;
    }
    if (!testResult.hidden) {
      testResult.actual = typeof actual === 'string' ? actual.slice(0, MAX_ACTUAL_LENGTH) : 'undefined';
    }
  } catch (e) {
    if (!testResult.hidden) {
      result.error = `Runtime error: ${e.message}`;
    } else if (String(e.message).includes('timed out')) {
      result.error = 'Time limit exceeded';
    } else {
      result.error = 'Runtime error';
    }
  }

  // Clear logs after every test, but only show output from visible tests.
  const lines = takeLogs();
  if (!testResult.hidden) {
    outputLines.push(...lines);
  }

  if (result.error) {
    break;
  }
}
result.runtimeMs = Date.now() - startTime;

finish();
