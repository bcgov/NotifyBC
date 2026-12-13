import path from 'path';
export default {
  ...(process.env.NODE_ENV === 'test'
    ? {}
    : { dbPath: path.join(__dirname, '..', '..', 'server/database') }),
};
