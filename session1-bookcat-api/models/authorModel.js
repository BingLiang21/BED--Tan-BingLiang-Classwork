const sql = require('mssql');
const dbConfig = require('../dbConfig');

async function getAllAuthors() {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const result = await connection.request().query('SELECT AuthorID, Name FROM Author');
        return result.recordset;
    } finally {
        if (connection) await connection.close();
    }
}

async function getAuthorById(id) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const result = await connection.request()
            .input('id', id)
            .query('SELECT AuthorID, Name FROM Author WHERE AuthorID = @id');
        return result.recordset[0] || null;
    } finally {
        if (connection) await connection.close();
    }
}

async function createAuthor(id, name) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const result = await connection.request()
            .input('id', id)
            .input('name', name)
            .query('INSERT INTO Author (AuthorID, Name) OUTPUT INSERTED.* VALUES (@id, @name)');
        return result.recordset[0];
    } finally {
        if (connection) await connection.close();
    }
}

async function updateAuthor(id, name) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const result = await connection.request()
            .input('id', id)
            .input('name', name)
            .query('UPDATE Author SET Name = @name OUTPUT INSERTED.* WHERE AuthorID = @id');
        return result.recordset[0] || null;
    } finally {
        if (connection) await connection.close();
    }
}

async function deleteAuthor(id) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const result = await connection.request()
            .input('id', id)
            .query('DELETE FROM Author WHERE AuthorID = @id');
        return result.rowsAffected[0] > 0;
    } finally {
        if (connection) await connection.close();
    }
}

module.exports = {
    getAllAuthors,
    getAuthorById,
    createAuthor,
    updateAuthor,
    deleteAuthor,
};