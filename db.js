var mysql = require('mysql');

function buildSslConfig() {
    if (process.env.DB_SSL !== 'true') return undefined;
    return {
        rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false'
    };
}

var dbName = process.env.DB_NAME || 'reuse';
var sslConfig = buildSslConfig();

var con = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: Number(process.env.DB_PORT || 3306),
    ...(sslConfig ? { ssl: sslConfig } : {})
});

con.connect(function(err) {
    if (err) {
        console.error('MySQL connection failed:', err.message);
        process.exit(1);
    }

    if (process.env.DB_SKIP_CREATE_DB === 'true') {
        console.log('Skipping CREATE DATABASE; using ' + dbName + '.');
        con.end();
        return;
    }

    con.query('CREATE DATABASE IF NOT EXISTS `' + dbName.replace(/`/g, '') + '`', function(err) {
        if (err) {
            console.error('CREATE DATABASE failed:', err.message);
            process.exit(1);
        }
        console.log('ReuseLab database ready: ' + dbName);
        con.end();
    });
});
