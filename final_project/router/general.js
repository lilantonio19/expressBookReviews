const express = require('express');
const axios = require('axios');
const books = require("./booksdb.js");
const { isValid, users } = require("./auth_users.js");
const public_users = express.Router();

const BASE_URL = process.env.BASE_URL || "http://localhost:5000";

const findByIsbn = (isbn) =>
  Object.prototype.hasOwnProperty.call(books, isbn) ? books[isbn] : null;

const findBy = (field, value) =>
  Object.entries(books)
    .filter(([, book]) => book[field].toLowerCase() === value.toLowerCase())
    .map(([isbn, book]) => ({ isbn, ...book }));

// Register a new user
public_users.post("/register", (req, res) => {
  const { username, password } = req.body || {};

  if (!isValid(username) || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }
  if (users.some((user) => user.username === username)) {
    return res.status(409).json({ message: "User already exists!" });
  }

  users.push({ username, password });
  return res.status(201).json({ message: "User successfully registered. Now you can login" });
});

// Get the book list available in the shop
public_users.get('/', (req, res) => {
  return res.status(200).json(books);
});

// Get book details based on ISBN
public_users.get('/isbn/:isbn', (req, res) => {
  const book = findByIsbn(req.params.isbn);
  if (!book) {
    return res.status(404).json({ message: "Book not found" });
  }
  return res.status(200).json(book);
});

// Get book details based on author
public_users.get('/author/:author', (req, res) => {
  const result = findBy("author", req.params.author);
  if (result.length === 0) {
    return res.status(404).json({ message: "No books found for this author" });
  }
  return res.status(200).json(result);
});

// Get all books based on title
public_users.get('/title/:title', (req, res) => {
  const result = findBy("title", req.params.title);
  if (result.length === 0) {
    return res.status(404).json({ message: "No books found with this title" });
  }
  return res.status(200).json(result);
});

// Get book review
public_users.get('/review/:isbn', (req, res) => {
  const book = findByIsbn(req.params.isbn);
  if (!book) {
    return res.status(404).json({ message: "Book not found" });
  }
  return res.status(200).json(book.reviews);
});

// ---------------------------------------------------------------------------
// Async/await client functions using Axios (they consume the routes above)
// ---------------------------------------------------------------------------

const fetchData = async (path) => {
  try {
    const response = await axios.get(`${BASE_URL}${path}`);
    return response.data;
  } catch (error) {
    const message = error.response?.data?.message || error.message;
    throw new Error(`Request to ${path} failed: ${message}`);
  }
};

// Get all books
const getAllBooks = async () => fetchData("/");

// Get book details by ISBN
const getBookByISBN = async (isbn) => fetchData(`/isbn/${encodeURIComponent(isbn)}`);

// Get book details by author
const getBooksByAuthor = async (author) => fetchData(`/author/${encodeURIComponent(author)}`);

// Get book details by title
const getBooksByTitle = async (title) => fetchData(`/title/${encodeURIComponent(title)}`);

module.exports.general = public_users;
module.exports.getAllBooks = getAllBooks;
module.exports.getBookByISBN = getBookByISBN;
module.exports.getBooksByAuthor = getBooksByAuthor;
module.exports.getBooksByTitle = getBooksByTitle;
