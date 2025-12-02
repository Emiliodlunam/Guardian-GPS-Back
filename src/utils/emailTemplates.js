exports.verifyEmailTemplate = (code) => `
  <html>
    <body>
      <p>Your verification code is <b>${code}</b></p>
    </body>
  </html>
`;
