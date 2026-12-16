// core/errors.js: shared error type, codes, a small validator and the Express error mapper.
// Error shape: { error: { code, message, details } } (DESIGN.md Section 4).

export const CODES = Object.freeze({
  VALIDATION: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CAPACITY_FULL: 409,
  AFTER_CUTOFF: 409,
  DUPLICATE: 409,
  INVALID_STATE: 409,
  NOT_WORKING_DAY: 422,
  TRIAL_NOT_ELIGIBLE: 422,
  DIET_MISMATCH: 422,
  CAPACITY_BELOW_COMMITTED: 409, // COOK design 5.4
  INTERNAL: 500,
});

const DEFAULT_MESSAGES = {
  VALIDATION: 'The request is not valid',
  UNAUTHENTICATED: 'Please log in',
  FORBIDDEN: 'You are not allowed to do this',
  NOT_FOUND: 'Not found',
  INTERNAL: 'Something went wrong',
};

export class AppError extends Error {
  /**
   * @param {string} code    one of CODES, or a module-specific code
   * @param {number} [status] HTTP status; defaults to the code's status, else 422
   * @param {object} [details]
   * @param {string} [message]
   */
  constructor(code, status, details = {}, message) {
    super(message ?? DEFAULT_MESSAGES[code] ?? code);
    this.name = 'AppError';
    this.code = code;
    this.status = status ?? CODES[code] ?? 422;
    this.details = details;
  }
}

/** Shorthand: fail('NOT_FOUND', 'Meal not found', { mealId }). */
export function fail(code, message, details = {}, status) {
  return new AppError(code, status, details, message);
}

// ---------------------------------------------------------------------------
// Validation
//
// A field rule: { type: 'string'|'int'|'number'|'bool'|'date'|'time'|'array'|'object',
//   required, nullable, min, max (value or length), enum: [...], pattern: RegExp,
//   items: rule (arrays), fields: schema (objects) }
// validate() returns a new object with only the declared fields; unknown fields
// are dropped, so a client can never set a field the schema does not name
// (for example an amount, SEC-B10).

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function checkField(path, value, rule, problems) {
  if (value === undefined) {
    if (rule.required) problems.push({ field: path, issue: 'required' });
    return undefined;
  }
  if (value === null) {
    if (!rule.nullable) problems.push({ field: path, issue: 'must not be null' });
    return null;
  }
  const bad = (issue) => {
    problems.push({ field: path, issue });
    return undefined;
  };
  switch (rule.type) {
    case 'string':
      if (typeof value !== 'string') return bad('must be text');
      value = value.trim();
      if (rule.required && value === '') return bad('required');
      if (rule.min !== undefined && value.length < rule.min) return bad(`at least ${rule.min} characters`);
      if (rule.max !== undefined && value.length > rule.max) return bad(`at most ${rule.max} characters`);
      if (rule.pattern && !rule.pattern.test(value)) return bad('wrong format');
      break;
    case 'int':
      if (!Number.isInteger(value)) return bad('must be a whole number');
      break;
    case 'number':
      if (typeof value !== 'number' || !Number.isFinite(value)) return bad('must be a number');
      break;
    case 'bool':
      if (typeof value !== 'boolean') return bad('must be true or false');
      break;
    case 'date':
      if (typeof value !== 'string' || !DATE_RE.test(value) || Number.isNaN(Date.parse(value)))
        return bad('must be a date YYYY-MM-DD');
      if (new Date(value).toISOString().slice(0, 10) !== value) return bad('must be a real date');
      break;
    case 'time':
      if (typeof value !== 'string' || !TIME_RE.test(value)) return bad('must be a time HH:MM');
      break;
    case 'array': {
      if (!Array.isArray(value)) return bad('must be a list');
      if (rule.min !== undefined && value.length < rule.min) return bad(`at least ${rule.min} items`);
      if (rule.max !== undefined && value.length > rule.max) return bad(`at most ${rule.max} items`);
      if (rule.items) value = value.map((v, i) => checkField(`${path}[${i}]`, v, rule.items, problems));
      break;
    }
    case 'object':
      if (typeof value !== 'object' || Array.isArray(value)) return bad('must be an object');
      if (rule.fields) value = collect(value, rule.fields, problems, `${path}.`);
      break;
    default:
      throw new Error(`Unknown rule type "${rule.type}" for ${path}`);
  }
  if ((rule.type === 'int' || rule.type === 'number') && rule.min !== undefined && value < rule.min)
    return bad(`must be at least ${rule.min}`);
  if ((rule.type === 'int' || rule.type === 'number') && rule.max !== undefined && value > rule.max)
    return bad(`must be at most ${rule.max}`);
  if (rule.enum && !rule.enum.includes(value)) return bad(`must be one of ${rule.enum.join(', ')}`);
  return value;
}

function collect(input, schema, problems, prefix = '') {
  const out = {};
  for (const [name, rule] of Object.entries(schema)) {
    const v = checkField(prefix + name, input?.[name], rule, problems);
    if (v !== undefined) out[name] = v;
  }
  return out;
}

/** Validate `input` against `schema`; throws AppError VALIDATION listing every problem. */
export function validate(schema, input) {
  const problems = [];
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new AppError('VALIDATION', 400, { problems: [{ field: '', issue: 'must be an object' }] });
  }
  const out = collect(input, schema, problems);
  if (problems.length) throw new AppError('VALIDATION', 400, { problems });
  return out;
}

// ---------------------------------------------------------------------------
// Express handlers

export function notFoundHandler(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: `No route ${req.method} ${req.path}`, details: {} } });
}

// eslint-disable-next-line no-unused-vars
export function errorMapper(err, req, res, next) {
  let e = err;
  if (!(e instanceof AppError)) {
    if (err?.type === 'entity.parse.failed') {
      e = new AppError('VALIDATION', 400, {}, 'The request body is not valid JSON');
    } else if (err?.type === 'entity.too.large') {
      e = new AppError('VALIDATION', 413, {}, 'The request body is too large');
    } else if (err?.name === 'MulterError') {
      const message = err.code === 'LIMIT_FILE_SIZE' ? 'The file is larger than 5 MB' : err.message;
      e = new AppError('VALIDATION', 400, { reason: err.code }, message);
    } else {
      if (process.env.NODE_ENV !== 'test' || process.env.DABBA_LOG_ERRORS) console.error(err);
      e = new AppError('INTERNAL', 500);
    }
  }
  res.status(e.status).json({ error: { code: e.code, message: e.message, details: e.details ?? {} } });
}
