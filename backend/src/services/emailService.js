import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// PREMIUM CSS FOR EMAILS
const EMAIL_STYLE = `
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  color: #2c1810;
  background-color: #fcfaf7;
  line-height: 1.6;
`;

const STATUS_COLORS = {
  posted: { bg: '#ecfdf5', text: '#059669', border: '#d1fae5' },
  failed: { bg: '#fff1f2', text: '#e11d48', border: '#ffe4e6' },
  scheduled: { bg: '#f0f9ff', text: '#0284c7', border: '#e0f2fe' },
  queued: { bg: '#fffaf0', text: '#d97706', border: '#fef3c7' },
  default: { bg: '#f8fafc', text: '#475569', border: '#f1f5f9' }
};

/**
 * Send job failure notification email
 */
export const sendJobFailureEmail = async (userEmail, jobId, error) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;

  const mailOptions = {
    from: `"QueueAI Neural Link" <${process.env.EMAIL_USER}>`,
    to: userEmail,
    subject: '🚨 System Interruption Detected',
    html: `
      <div style="${EMAIL_STYLE} padding: 40px; border-radius: 24px; max-width: 600px; margin: 20px auto; border: 1px solid rgba(0,0,0,0.05); shadow: 0 10px 30px rgba(0,0,0,0.02);">
        <div style="margin-bottom: 30px;">
          <h2 style="font-size: 24px; font-weight: 800; margin-bottom: 8px;">Neural Link Interrupted</h2>
          <p style="font-size: 14px; color: #6b5d56; margin: 0;">Operational Audit: Task ${jobId}</p>
        </div>
        
        <div style="background: #fff; padding: 25px; border-radius: 20px; border: 1px solid #ffe4e6; margin-bottom: 30px;">
          <p style="font-size: 12px; font-weight: 900; color: #e11d48; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px;">Diagnostic Error</p>
          <p style="font-size: 15px; font-weight: 500; color: #2c1810; margin: 0; font-style: italic;">"${error}"</p>
        </div>

        <p style="font-size: 14px; margin-bottom: 30px;">The autonomous neural task encountered interference and has been paused. Please log in to the dashboard to initiate a manual retry.</p>

        <a href="${process.env.FRONTEND_URL || '#'}" style="display: inline-block; background: #2c1810; color: #fff; text-decoration: none; padding: 16px 32px; border-radius: 12px; font-size: 12px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px;">Reconnect Uplink</a>
        
        <div style="margin-top: 40px; border-top: 1px solid rgba(0,0,0,0.05); padding-top: 20px;">
          <p style="font-size: 10px; color: #6b5d56; text-align: center; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">Powered by QueueAI Neural Engine</p>
        </div>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (err) {
    console.error(`[Email] Failed to send email: ${err.message}`);
  }
};

/**
 * PRO AUDIT: Send Operational Report Email
 */
export const sendOperationalReportEmail = async (userEmail, posts) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;

  const rows = posts.map(post => {
    const color = STATUS_COLORS[post.status] || STATUS_COLORS.default;
    return `
      <tr style="border-bottom: 1px solid rgba(0,0,0,0.05);">
        <td style="padding: 15px 10px;">
          <span style="display: inline-block; padding: 4px 8px; font-size: 10px; font-weight: 900; text-transform: uppercase; border-radius: 6px; background: ${color.bg}; color: ${color.text}; border: 1px solid ${color.border};">
            ${post.status}
          </span>
        </td>
        <td style="padding: 15px 10px; font-size: 13px; color: #2c1810; font-weight: 500; width: 300px;">
          <div style="display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden;">
            ${typeof post.content === 'string' ? post.content : post.content[0]}
          </div>
        </td>
        <td style="padding: 15px 10px; font-size: 11px; font-weight: 700; color: #6b5d56; text-transform: uppercase;">
          ${post.type}
        </td>
        <td style="padding: 15px 10px; font-size: 11px; font-family: monospace; color: #6b5d56; white-space: nowrap;">
          ${new Date(post.createdAt).toLocaleDateString()}
        </td>
      </tr>
    `;
  }).join('');

  const mailOptions = {
    from: `"QueueAI Neural Archives" <${process.env.EMAIL_USER}>`,
    to: userEmail,
    subject: '📋 Neural Intelligence Report',
    html: `
      <div style="${EMAIL_STYLE} padding: 40px; border-radius: 24px; max-width: 800px; margin: 20px auto; border: 1px solid rgba(0,0,0,0.05);">
        <div style="margin-bottom: 30px;">
          <h2 style="font-size: 26px; font-weight: 800; margin-bottom: 8px;">Intelligence Archives</h2>
          <p style="font-size: 12px; font-weight: 700; color: #6b5d56; text-transform: uppercase; letter-spacing: 2px;">Neural Operational Audit</p>
        </div>

        <div style="background: #fff; border-radius: 20px; border: 1px solid rgba(0,0,0,0.05); overflow: hidden;">
          <table style="width: 100%; border-collapse: collapse; text-align: left;">
            <thead style="background: #f3f1ed;">
              <tr>
                <th style="padding: 15px 10px; font-size: 10px; font-weight: 900; text-transform: uppercase; color: #6b5d56;">Status</th>
                <th style="padding: 15px 10px; font-size: 10px; font-weight: 900; text-transform: uppercase; color: #6b5d56;">Intelligence</th>
                <th style="padding: 15px 10px; font-size: 10px; font-weight: 900; text-transform: uppercase; color: #6b5d56;">Type</th>
                <th style="padding: 15px 10px; font-size: 10px; font-weight: 900; text-transform: uppercase; color: #6b5d56;">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        </div>

        <div style="margin-top: 40px; text-align: center; border-top: 1px solid rgba(0,0,0,0.05); padding-top: 20px;">
          <p style="font-size: 11px; font-weight: 600; margin-bottom: 20px;">Real-time intelligence feed is active.</p>
          <a href="${process.env.FRONTEND_URL || '#'}" style="display: inline-block; background: #c5e132; color: #2c1810; text-decoration: none; padding: 14px 28px; border-radius: 12px; font-size: 11px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px;">View Full Dashboard</a>
        </div>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (err) {
    console.error(`[Email] Failed to send report: ${err.message}`);
  }
};

/**
 * Send session expiration notification email
 */
export const sendSessionExpiredEmail = async (userEmail, username) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;

  const mailOptions = {
    from: `"QueueAI Security" <${process.env.EMAIL_USER}>`,
    to: userEmail,
    subject: `🚨 Neural Link Severed: @${username}`,
    html: `
      <div style="${EMAIL_STYLE} padding: 40px; border-radius: 24px; max-width: 600px; margin: 20px auto; border: 1px solid rgba(0,0,0,0.05);">
        <h2 style="font-size: 24px; font-weight: 800; color: #2c1810;">Re-authentication Required</h2>
        <p style="font-size: 15px;">The autonomous session for <strong>@${username}</strong> has expired or been invalidated by the host.</p>
        
        <div style="background: #fff8e1; padding: 20px; border-radius: 15px; border-left: 5px solid #ffc107; margin: 25px 0;">
          <p style="font-size: 14px; font-weight: 700; margin: 0; color: #856404;">Security Protocol Active</p>
          <p style="font-size: 13px; margin: 10px 0 0; color: #856404;">QueueAI has paused all deployments for this account to prevent shadow-bans.</p>
        </div>

        <a href="${process.env.FRONTEND_URL || '#'}" style="display: inline-block; background: #2c1810; color: #fff; text-decoration: none; padding: 16px 32px; border-radius: 12px; font-size: 12px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px;">Restore Linkage</a>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (err) {
    console.error(`[Email] Failed to send session email: ${err.message}`);
  }
};
