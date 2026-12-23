var mysql = require('mysql');
var bcrypt = require('bcryptjs');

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

    function afterDatabaseReady() {
        con.changeUser({ database: dbName }, function(err) {
            if (err) {
                console.error('Could not select database ' + dbName + ':', err.message);
                process.exit(1);
            }

            var sqls = [
                "CREATE TABLE IF NOT EXISTS users (user_id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(120) NOT NULL UNIQUE, password VARCHAR(255) NOT NULL, role VARCHAR(20) DEFAULT 'student')",
                "CREATE TABLE IF NOT EXISTS components (component_id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120) NOT NULL, category VARCHAR(80) NOT NULL, specifications TEXT, source_project VARCHAR(150), quantity INT NOT NULL DEFAULT 0, available_quantity INT NOT NULL DEFAULT 0, condition_status VARCHAR(30) DEFAULT 'Not Tested', test_notes TEXT, qr_code TEXT)",
                "CREATE TABLE IF NOT EXISTS reservations (reservation_id INT AUTO_INCREMENT PRIMARY KEY, student_id INT NOT NULL, component_id INT NOT NULL, quantity INT NOT NULL, borrow_date DATE NOT NULL, return_date DATE NOT NULL, status VARCHAR(30) DEFAULT 'Pending')",
                "CREATE TABLE IF NOT EXISTS returns (return_id INT AUTO_INCREMENT PRIMARY KEY, reservation_id INT NOT NULL, return_date DATETIME, condition_after_return VARCHAR(30), notes TEXT)"
            ];

            function next(i) {
                if (i === sqls.length) return seedAdmin();
                con.query(sqls[i], function(e) {
                    if (e) {
                        console.error('Schema query failed:', e.message);
                        process.exit(1);
                    }
                    next(i + 1);
                });
            }

            function seedAdmin() {
                var email = (process.env.REUSELAB_ADMIN_EMAIL || 'admin@reuselab.com').trim().toLowerCase();
                var password = process.env.REUSELAB_ADMIN_PASSWORD || 'Admin@123';

                bcrypt.hash(password, 10, function(e, hash) {
                    if (e) {
                        console.error('Password hash failed:', e.message);
                        process.exit(1);
                    }

                    con.query('SELECT user_id FROM users WHERE email=?', [email], function(e, rows) {
                        if (e) {
                            console.error('Admin lookup failed:', e.message);
                            process.exit(1);
                        }
                        if (rows.length) {
                            con.query("UPDATE users SET role='admin', password=? WHERE user_id=?", [hash, rows[0].user_id], function(e) {
                                if (e) {
                                    console.error('Admin update failed:', e.message);
                                    process.exit(1);
                                }
                                done(email);
                            });
                        } else {
                            con.query("INSERT INTO users (name, email, password, role) VALUES ('ReuseLab Admin', ?, ?, 'admin')", [email, hash], function(e) {
                                if (e) {
                                    console.error('Admin insert failed:', e.message);
                                    process.exit(1);
                                }
                                done(email);
                            });
                        }
                    });
                });
            }

            function done(email) {
                console.log('Database and tables ready.');
                console.log('Admin email: ' + email);
                console.log('Admin password was loaded from REUSELAB_ADMIN_PASSWORD (or default if unset).');
                con.end();
            }

            next(0);
        });
    }

    if (process.env.DB_SKIP_CREATE_DB === 'true') {
        afterDatabaseReady();
        return;
    }

    con.query('CREATE DATABASE IF NOT EXISTS `' + dbName.replace(/`/g, '') + '`', function(err) {
        if (err) {
            console.error('CREATE DATABASE failed:', err.message);
            process.exit(1);
        }
        afterDatabaseReady();
    });
});
