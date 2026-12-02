import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { sendOrderConfirmationEmail, sendPasswordResetEmail, sendVerificationEmail } from './services.js';

test('account emails can be delivered to a local SMTP server', async () => {
  const messages: string[] = [];
  const server = net.createServer(socket => {
    let input = '', body = '', collecting = false;
    socket.setEncoding('utf8');
    socket.write('220 localhost QA SMTP\r\n');
    socket.on('data', chunk => {
      input += chunk;
      let end: number;
      while ((end = input.indexOf('\r\n')) >= 0) {
        const line = input.slice(0, end);
        input = input.slice(end + 2);
        if (collecting) {
          if (line === '.') { messages.push(body); body = ''; collecting = false; socket.write('250 queued\r\n'); }
          else body += line + '\n';
        } else if (/^EHLO|^HELO/i.test(line)) socket.write('250-localhost\r\n250 SIZE 1000000\r\n');
        else if (/^MAIL FROM:|^RCPT TO:/i.test(line)) socket.write('250 OK\r\n');
        else if (/^DATA$/i.test(line)) { collecting = true; socket.write('354 End data\r\n'); }
        else if (/^QUIT$/i.test(line)) { socket.write('221 Bye\r\n'); socket.end(); }
        else socket.write('250 OK\r\n');
      }
    });
  });
  const keys = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'CLIENT_URL'] as const;
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    process.env.SMTP_HOST = '127.0.0.1';
    process.env.SMTP_PORT = String(address.port);
    process.env.SMTP_USER = 'qa@example.test';
    process.env.SMTP_PASSWORD = '';
    process.env.CLIENT_URL = 'http://127.0.0.1:43127';
    const user = { email: 'customer@example.test', emailVerificationToken: 'qa-verify-token', passwordResetToken: 'qa-reset-token' };
    assert.equal(await sendVerificationEmail(user), true);
    assert.equal(await sendPasswordResetEmail(user), true);
    assert.equal(await sendOrderConfirmationEmail({ customer: {name: 'QA', email: user.email}, orderNumber: 'QA-123', status: 'Pending', paymentMethod: 'cod', paymentStatus: 'pending', total: 299 }), true);
    assert.equal(messages.length, 3);
    assert.match(messages[0], /Verify your/);
    assert.match(messages[1], /Reset your/);
    assert.match(messages[2], /QA-123/);
    assert.match(messages[2], /Cash on delivery/);
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
