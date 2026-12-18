import nodemailer from 'nodemailer';
import logger from '../utils/logger.js';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// PREMIUM CSS FOR EMAILS (Synced with emailService.js)
const EMAIL_STYLE = `
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  color: #2c1810;
  background-color: #fcfaf7;
  line-height: 1.6;
`;

/**
 * 🛰️ NEURAL NOTIFICATION SERVICE - PREMIUM EDITION
 */
export const sendDeploymentEmail = async (userEmail, accountName, tweetContent) => {
  try {
    if (!process.env.EMAIL_USER) return;

    const mailOptions = {
      from: `"QueueAI Operations" <${process.env.EMAIL_USER}>`,
      to: userEmail,
      subject: `🚀 Successful Deployment: @${accountName}`,
      html: `
        <div style="${EMAIL_STYLE} padding: 40px; border-radius: 24px; max-width: 600px; margin: 20px auto; border: 1px solid rgba(0,0,0,0.05);">
          <div style="margin-bottom: 30px;">
            <h2 style="font-size: 24px; font-weight: 800; margin-bottom: 8px;">Mission Accomplished</h2>
            <p style="font-size: 12px; font-weight: 700; color: #6b5d56; text-transform: uppercase; letter-spacing: 2px;">Neural Deployment Successful</p>
          </div>

          <p style="font-size: 14px; color: #2c1810;">Your agent <b style="color: #059669;">@${accountName}</b> has successfully deployed intelligence to the fleet.</p>
          
          <div style="background: #fff; padding: 25px; border-radius: 20px; border: 1px solid #d1fae5; margin: 25px 0; font-style: italic; color: #2c1810; border-left: 5px solid #059669;">
            "${tweetContent}"
          </div>

          <div style="background: #f0f9ff; padding: 15px; border-radius: 12px; display: inline-block;">
            <p style="font-size: 11px; font-weight: 800; color: #0284c7; margin: 0; text-transform: uppercase;">Neural Uplink Status: STABLE</p>
          </div>

          <div style="margin-top: 40px; border-top: 1px solid rgba(0,0,0,0.05); padding-top: 20px;">
             <a href="${process.env.FRONTEND_URL || '#'}" style="text-decoration: none; font-size: 12px; font-weight: 800; color: #2c1810; text-transform: uppercase; letter-spacing: 1px;">Open Intelligence Dashboard →</a>
          </div>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    logger.info(`[Notification] Deployment email sent to ${userEmail}`);
  } catch (err) {
    logger.error(`[Notification] Failed to send email: ${err.message}`);
  }
};

export const sendAgentAlert = async (userEmail, accountName, reason) => {
  try {
    if (!process.env.EMAIL_USER) return;

    const mailOptions = {
      from: `"QueueAI ALERT" <${process.env.EMAIL_USER}>`,
      to: userEmail,
      subject: `⚠️ CRITICAL: Agent Offline - @${accountName}`,
      html: `
        <div style="${EMAIL_STYLE} padding: 40px; border-radius: 24px; max-width: 600px; margin: 20px auto; border: 1px solid #ffe4e6;">
          <div style="margin-bottom: 30px;">
            <h2 style="font-size: 24px; font-weight: 800; color: #e11d48; margin-bottom: 8px;">Neural Link Severed</h2>
            <p style="font-size: 12px; font-weight: 700; color: #6b5d56; text-transform: uppercase; letter-spacing: 2px;">Critical System Interference</p>
          </div>

          <p style="font-size: 15px; color: #2c1810;">Your neural agent <b>@${accountName}</b> is currently offline and requires manual intervention.</p>
          
          <div style="background: #fff1f2; padding: 20px; border-radius: 15px; border-left: 5px solid #e11d48; margin: 25px 0;">
            <p style="font-size: 12px; font-weight: 900; color: #e11d48; text-transform: uppercase; margin-bottom: 5px;">Diagnostic Reason</p>
            <p style="font-size: 14px; margin: 0; font-weight: 600;">${reason}</p>
          </div>

          <p style="font-size: 13px; color: #6b5d56; margin-bottom: 30px;">Possible causes: Session Expiry, X.com Security Challenges, or Authentication Revoked.</p>

          <a href="${process.env.FRONTEND_URL || '#'}" style="display: inline-block; background: #2c1810; color: #fff; text-decoration: none; padding: 16px 32px; border-radius: 12px; font-size: 12px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px;">Re-establish Uplink</a>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
  } catch (err) {
    logger.error(`[Notification] Alert email failed: ${err.message}`);
  }
};

export const sendGeneralNotification = async (userEmail, subject, message) => {
  try {
    if (!process.env.EMAIL_USER) return;

    const mailOptions = {
      from: `"QueueAI Updates" <${process.env.EMAIL_USER}>`,
      to: userEmail,
      subject: subject,
      html: `
        <div style="${EMAIL_STYLE} padding: 40px; border-radius: 24px; max-width: 600px; margin: 20px auto; border: 1px solid rgba(0,0,0,0.05);">
          <h2 style="font-size: 22px; font-weight: 800; color: #2c1810; margin-bottom: 20px;">System Update</h2>
          <p style="font-size: 15px;">${message}</p>
          <div style="margin-top: 40px; border-top: 1px solid rgba(0,0,0,0.05); padding-top: 20px;">
            <p style="font-size: 11px; color: #718096; text-transform: uppercase; font-weight: 700;">Sent via QueueAI Autonomous Engine</p>
          </div>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
  } catch (err) {
    logger.error(`[Notification] General email failed: ${err.message}`);
  }
};

export const sendPaymentSuccessEmail = async (userEmail, userName, amount) => {
  try {
    if (!process.env.EMAIL_USER) return;

    const mailOptions = {
      from: `"QueueAI Billing" <${process.env.EMAIL_USER}>`,
      to: userEmail,
      subject: `💎 Welcome to NEURAL ELITE, ${userName}!`,
      html: `
        <div style="${EMAIL_STYLE} padding: 40px; border-radius: 24px; max-width: 600px; margin: 20px auto; border: 1px solid #dcfce7; background: linear-gradient(to bottom, #f0fdf4, #ffffff);">
          <div style="text-align: center; margin-bottom: 30px;">
            <div style="font-size: 48px; margin-bottom: 10px;">💎</div>
            <h2 style="font-size: 26px; font-weight: 800; color: #166534; margin: 0;">Payment Successful</h2>
            <p style="color: #15803d; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; font-size: 11px;">Neural Elite Status: UNLOCKED</p>
          </div>
          
          <p style="font-size: 15px;">Hello <b>${userName}</b>,</p>
          <p style="font-size: 15px;">Your intelligence uplink has been upgraded to <b>Neural Elite</b>. You now have unlimited access to all autonomous deployment protocols.</p>

          <div style="background: #fff; padding: 25px; border-radius: 20px; border: 1px solid #e2e8f0; margin: 25px 0;">
             <table width="100%">
               <tr>
                 <td style="font-size: 13px; color: #64748b;">Plan Name</td>
                 <td style="text-align: right; font-weight: 800;">Neural Elite (Monthly)</td>
               </tr>
               <tr>
                 <td style="font-size: 13px; color: #64748b;">Amount Paid</td>
                 <td style="text-align: right; font-weight: 800;">₹${amount}</td>
               </tr>
               <tr>
                 <td style="font-size: 13px; color: #64748b;">Status</td>
                 <td style="text-align: right; color: #059669; font-weight: 900;">PAID</td>
               </tr>
             </table>
          </div>

          <div style="text-align: center; margin-top: 35px;">
            <a href="${process.env.FRONTEND_URL || '#'}" style="display: inline-block; background: #059669; color: #fff; text-decoration: none; padding: 16px 32px; border-radius: 12px; font-size: 12px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px;">Start Deploying →</a>
          </div>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    logger.info(`[Billing] Payment success email sent to ${userEmail}`);
  } catch (err) {
    logger.error(`[Billing] Failed to send success email: ${err.message}`);
  }
};
