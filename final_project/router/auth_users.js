const express = require('express');
const jwt = require('jsonwebtoken');
const books = require("./booksdb.js");
const regd_users = express.Router();

const JWT_SECRET = "access";

let users = [];

// Returns true if the username has a valid format
const isValid = (username) => typeof username === "string" && username.trim().length > 0;

// Returns true if username and password match a registered user
const authenticatedUser = (username, password) =>
  users.some((user) => user.username === username && user.password === password);

const findByIsbn = (isbn) =>
  Object.prototype.hasOwnProperty.call(books, isbn) ? books[isbn] : null;

// Only registered users can login
regd_users.post("/login", (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }
  if (!authenticatedUser(username, password)) {
    return res.status(401).json({ message: "Invalid login. Check username and password" });
  }

  const accessToken = jwt.sign({ username }, JWT_SECRET, { expiresIn: "1h" });
  req.session.authorization = { accessToken, username };
  return res.status(200).json({ message: "User successfully logged in" });
});

// Add or modify a book review
regd_users.put("/auth/review/:isbn", (req, res) => {
  const book = findByIsbn(req.params.isbn);
  const review = req.query.review || req.body?.review;
  const { username } = req.user;

  if (!book) {
    return res.status(404).json({ message: "Book not found" });
  }
  if (typeof review !== "string" || !review.trim()) {
    return res.status(400).json({ message: "Review text is required" });
  }

  const action = Object.prototype.hasOwnProperty.call(book.reviews, username) ? "modified" : "added";
  book.reviews[username] = review;
  return res.status(200).json({ message: `Review successfully ${action}`, reviews: book.reviews });
});

// Delete the logged in user's own review
regd_users.delete("/auth/review/:isbn", (req, res) => {
  const book = findByIsbn(req.params.isbn);
  const { username } = req.user;

  if (!book) {
    return res.status(404).json({ message: "Book not found" });
  }
  if (!Object.prototype.hasOwnProperty.call(book.reviews, username)) {
    return res.status(404).json({ message: "You have no review for this book" });
  }

  delete book.reviews[username];
  return res.status(200).json({
    message: `Review for ISBN ${req.params.isbn} posted by user ${username} deleted`,
    reviews: book.reviews
  });
});

module.exports.authenticated = regd_users;
module.exports.isValid = isValid;
module.exports.users = users;
module.exports.JWT_SECRET = JWT_SECRET;
