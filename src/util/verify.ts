export const isBool = (v: unknown): v is boolean => typeof v === 'boolean';

export const isInt = (v: unknown): v is number =>
  typeof v === 'number' && isFinite(v) && Math.round(v) === v;

export const isNum = (v: unknown): v is number =>
  typeof v === 'number' && isFinite(v);

export const isStr = (re: RegExp) => (v: unknown): v is string =>
  typeof v === 'string' && v.length <= 32 && re.test(v);

export const isText = (v: unknown): v is string =>
  typeof v === 'string' && v.length <= 256;

export const isHash = (len: number) => (v: unknown): v is string =>
  typeof v === 'string' && v.length === len;

export const isArr = <T>(check: (v: unknown) => v is T) =>
  (v: unknown): v is T[] => {
    if (!Array.isArray(v)) return false;
    return v.every(check);
  };

export const isObj = (
  keyCheck: (v: unknown) => v is string,
  valCheck: (v: unknown) => boolean,
) => (v: unknown): v is Record<string, unknown> => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  for (const [k, val] of Object.entries(v)) {
    if (!keyCheck(k) || !valCheck(val)) return false;
  }
  return true;
};

export const gameNameRe = /^[A-Za-z0-9_ ]+$/;
export const presetRe = /^[a-z_]+$/;
export const settingKeyRe = /^[a-z_]+$/;
export const tickKeyRe = /^[0-9]+$/;
