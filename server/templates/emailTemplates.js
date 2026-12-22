export const renderLuxuryEmail = ({ title, preheader = '', bodyHtml, ctaText = '', ctaUrl = '' }) => {
  return `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FAF6F0;font-family:'Segoe UI',Arial,sans-serif;color:#2B211E;">
    <span style="display:none;max-height:0;overflow:hidden;">${preheader}</span>
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FAF6F0;padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E8DCCB;box-shadow:0 12px 32px rgba(61,14,27,0.08);">
            <tr>
              <td style="background:linear-gradient(135deg,#3D0E1B,#5A1828);padding:28px 32px;text-align:center;">
                <div style="font-family:Georgia,'Times New Roman',serif;font-size:28px;letter-spacing:6px;color:#E8D5A3;font-weight:bold;">VELORA</div>
                <div style="font-size:11px;letter-spacing:2.5px;color:#FAF6F0;opacity:0.85;margin-top:6px;text-transform:uppercase;">We Design Moments. You Create Memories.</div>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h2 style="font-family:Georgia,'Times New Roman',serif;color:#3D0E1B;margin-top:0;margin-bottom:16px;font-size:22px;">${title}</h2>
                <div style="font-size:15px;line-height:1.65;color:#2B211E;">
                  ${bodyHtml}
                </div>
                ${
                  ctaText && ctaUrl
                    ? `<div style="margin-top:28px;text-align:center;">
                        <a href="${ctaUrl}" style="display:inline-block;background:#5A1828;color:#FAF6F0;text-decoration:none;padding:13px 28px;border-radius:8px;font-weight:600;font-size:14px;letter-spacing:0.5px;border:1px solid #C8A253;">${ctaText}</a>
                      </div>`
                    : ''
                }
              </td>
            </tr>
            <tr>
              <td style="background:#EFE7DA;padding:20px 32px;text-align:center;font-size:12px;color:#6E5A52;">
                <p style="margin:0 0 6px 0;">VELORA Luxury Event Design &amp; Management</p>
                <p style="margin:0;">This is an automated message from your VELORA Concierge.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;
};
