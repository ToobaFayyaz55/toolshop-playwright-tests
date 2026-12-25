import { expect, test } from '../../src/fixtures';
import type { ContactMessage } from '../../src/pages/contact-page';

const message: ContactMessage = {
  firstName: 'Test',
  lastName: 'Visitor',
  email: 'visitor@example.com',
  subject: 'Warranty',
  message: 'This is an automated test message about the warranty on a drill.',
};

test.describe('Contact form', () => {
  test.beforeEach(async ({ contactPage }) => {
    await contactPage.open();
  });

  test('a visitor can send a message', async ({ contactPage }) => {
    await contactPage.fill(message);
    await contactPage.submit.click();

    await expect(contactPage.confirmation).toBeVisible();
  });

  // Boundary values: the message needs at least 50 characters.
  test('a message of 49 characters is too short', async ({ contactPage }) => {
    await contactPage.fill({ ...message, message: 'x'.repeat(49) });
    await contactPage.submit.click();

    await expect(contactPage.fieldError('message')).toHaveText('Message must be minimal 50 characters');
    await expect(contactPage.confirmation).toBeHidden();
  });

  test('a message of 50 characters is accepted', async ({ contactPage }) => {
    await contactPage.fill({ ...message, message: 'x'.repeat(50) });
    await contactPage.submit.click();

    await expect(contactPage.confirmation).toBeVisible();
  });

  test('only a .txt file can be attached', async ({ contactPage }) => {
    await contactPage.fill(message);
    await contactPage.attachment.setInputFiles({
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(0),
    });
    await contactPage.submit.click();

    await expect(contactPage.fieldError('attachment')).toHaveText('File should have a txt extension.');
  });
});
