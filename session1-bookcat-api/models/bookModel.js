const sql = require('mssql');
const dbConfig = require('../dbConfig');

async function getAllBooks(title) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        let query = 'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book';
        if (title) {
            query += " WHERE Title LIKE '%' + @title + '%'";
            request.input('title', sql.VarChar(200), title);
        }
        const result = await request.query(query);
        return result.recordset;
    } finally {
        if (connection) await connection.close();
    }
}

async function getBookByIsbn(isbn) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const result = await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .query(
                'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book WHERE ISBN = @isbn'
            );
        return result.recordset[0] || null;
    } finally {
        if (connection) await connection.close();
    }
}

async function createBook(book) {
    let connection;
    let transaction;
    try {
        connection = await sql.connect(dbConfig);
        transaction = new sql.Transaction(connection);
        await transaction.begin();
        const bookRequest = transaction.request();
        bookRequest.input('isbn', sql.Char(10), book.isbn);
        bookRequest.input('title', sql.VarChar(200), book.title);
        bookRequest.input('yearPublish', sql.Char(4), book.yearPublish);
        bookRequest.input('publisherId', sql.SmallInt, book.publisherId);
        bookRequest.input('bookCat', sql.Char(2), book.bookCat);
        const bookResult = await bookRequest.query(
            'INSERT INTO Book (ISBN, Title, YearPublish, PublisherID, BookCat) ' +
            'OUTPUT INSERTED.* VALUES (@isbn, @title, @yearPublish, @publisherId, @bookCat)'
        );
        const authorRequest = transaction.request();
        authorRequest.input('isbn', sql.Char(10), book.isbn);
        authorRequest.input('authorId', sql.SmallInt, book.authorId);
        await authorRequest.query(
            'INSERT INTO BookAuthor (ISBN, AuthorID) VALUES (@isbn, @authorId)'
        );
        await transaction.commit();
        return bookResult.recordset[0];
    } catch (err) {
        if (transaction) {
            try {
                await transaction.rollback();
            } catch (rollbackErr) {
                console.error(rollbackErr);
            }
        }
        throw err;
    } finally {
        if (connection) await connection.close();
    }
}

async function addCopy(isbn, copyNo, rentalRate) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const result = await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .input('rentalRate', sql.SmallMoney, rentalRate)
            .query(`INSERT INTO BookCopy
                (ISBN, CopyNo, RentalRate, Status, DateIn)
              OUTPUT INSERTED.*
              VALUES (@isbn, @copyNo, @rentalRate, 'D',
                      CAST(GETDATE() AS date))`);
        return result.recordset[0];
    } finally {
        if (connection) await connection.close();
    }
}
module.exports = { getAllBooks, getBookByIsbn, createBook };