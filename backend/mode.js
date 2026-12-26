import 'dotenv/config';

// External services require an explicit, unseeded sandbox.
export const demo = process.env.OPSMIND_MODE !== 'sandbox';
