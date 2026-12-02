import net from 'node:net';
import assert from 'node:assert/strict';
import { sendPasswordResetEmail, sendVerificationEmail } from '../server/services.ts';
const messages=[];
const server=net.createServer(socket=>{
  let input='', collecting=false, body=''; socket.setEncoding('utf8'); socket.write('220 localhost QA SMTP\r\n');
  socket.on('data',chunk=>{input+=chunk; let end; while((end=input.indexOf('\r\n'))>=0){const line=input.slice(0,end);input=input.slice(end+2);
    if(collecting){if(line==='.') {messages.push(body);body='';collecting=false;socket.write('250 queued\r\n')} else body+=line+'\n';continue;}
    if(/^EHLO|^HELO/i.test(line))socket.write('250-localhost\r\n250 SIZE 1000000\r\n');
    else if(/^MAIL FROM:|^RCPT TO:/i.test(line))socket.write('250 OK\r\n');
    else if(/^DATA$/i.test(line)){collecting=true;socket.write('354 End data\r\n');}
    else if(/^QUIT$/i.test(line)){socket.write('221 Bye\r\n');socket.end();}
    else socket.write('250 OK\r\n');
  }});
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const address=server.address(); if(!address || typeof address==='string')throw Error('No QA server');
process.env.SMTP_HOST='127.0.0.1';process.env.SMTP_PORT=String(address.port);process.env.SMTP_USER='qa@example.test';process.env.SMTP_PASSWORD='';process.env.CLIENT_URL='http://127.0.0.1:43127';
try {
  const user={email:'customer@example.test',emailVerificationToken:'qa-verify-token',passwordResetToken:'qa-reset-token'};
  assert.equal(await sendVerificationEmail(user),true);assert.equal(await sendPasswordResetEmail(user),true);
  assert.equal(messages.length,2);assert.ok(messages[0].includes('Verify your'));assert.ok(messages[1].includes('Reset your'));
  console.log('SMTP_QA_PASS verification and reset messages accepted by localhost test server');
} finally { await new Promise(resolve=>server.close(resolve)); }
