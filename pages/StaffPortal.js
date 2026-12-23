// Screens used by admins and librarians: dashboard, books, fines.
class StaffPortal {
  constructor(page) {
    this.page = page;
    this.toast = page.locator('#toast');
    this.stats = {
      issued: page.locator('#statIssued'),
      overdue: page.locator('#statOverdue'),
      finesCollected: page.locator('#finePaid'),
      finesWaived: page.locator('#fineWaived'),
      finesOutstanding: page.locator('#fineOutstanding'),
    };
    this.stockHint = page.locator('#liveStockHint');
    this.returnDialog = page.locator('#fineModal');
    this.bookForm = page.locator('#bookModal');
    this.bookRows = page.locator('#bookTableBody tr');
  }

  async goTo(name) {
    await this.page.locator('#sidebarNav').getByRole('button', { name }).click();
  }

  async issueBook(book, member) {
    await this.page.locator('#issueBookInput').fill(book);
    await this.page.locator('#issueMemberInput').fill(member);
    await this.page.getByRole('button', { name: 'Issue Book' }).click();
  }

  async openReturn(book, member) {
    await this.page.locator('#issueBookInput').fill(book);
    await this.page.locator('#issueMemberInput').fill(member);
    await this.page.getByRole('button', { name: 'Return & Submit', exact: false }).first().click();
  }

  async confirmReturn(payment) {
    if (payment) await this.page.locator('#payMethod').selectOption(payment);
    await this.returnDialog.getByRole('button', { name: 'Confirm Return' }).click();
  }

  auditRow(text) {
    return this.page.locator('#auditTableBody tr', { hasText: text });
  }

  bookRow(title) {
    return this.bookRows.filter({ hasText: title });
  }

  async addBook({ isbn, title, author = 'Test Author', genre = 'Testing', copies = '1', price = '199' }) {
    await this.page.getByRole('button', { name: 'Add New Book' }).click();
    await this.page.locator('#newBookIsbn').fill(isbn);
    await this.page.locator('#newBookTitle').fill(title);
    await this.page.locator('#newBookAuthor').fill(author);
    await this.page.locator('#newBookGenre').fill(genre);
    await this.page.locator('#newBookCopies').fill(copies);
    await this.page.locator('#newBookPrice').fill(price);
    await this.page.getByRole('button', { name: 'Save Book' }).click();
  }
}

module.exports = { StaffPortal };
