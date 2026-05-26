import { Resend } from "resend";
import { logger } from "./logger";

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_ADDRESS = "El Aleph <onboarding@resend.dev>";
const APP_NAME = "El Aleph Retreat";

export interface BookingEmailData {
  guestName: string;
  guestEmail: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  bookingId: number;
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00-03:00");
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "America/Argentina/Buenos_Aires",
  });
}

function nights(checkIn: string, checkOut: string): number {
  const a = new Date(checkIn);
  const b = new Date(checkOut);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export async function sendAdminNewBookingAlert(data: BookingEmailData): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    logger.warn({ bookingId: data.bookingId }, "ADMIN_EMAIL not set — skipping admin alert");
    return;
  }

  const n = nights(data.checkIn, data.checkOut);
  const subject = `New booking request #${data.bookingId} — ${data.guestName}`;
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#F9F7F4;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#F9F7F4;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <!-- Header -->
          <tr>
            <td style="background-color:#663D22;padding:28px 40px;">
              <p style="margin:0;color:#C8852A;font-size:12px;letter-spacing:3px;text-transform:uppercase;">El Aleph Retreat — Admin</p>
              <h1 style="margin:6px 0 0;color:#F9F7F4;font-size:22px;font-weight:normal;">New Booking Request</h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:36px 40px;">
              <p style="margin:0 0 20px;color:#5a4232;font-size:15px;line-height:1.6;">
                A new booking request has been submitted and is awaiting your review.
              </p>
              <!-- Booking details -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#F9F7F4;border-left:4px solid #C8852A;border-radius:4px;margin:0 0 24px;">
                <tr>
                  <td style="padding:24px;">
                    <p style="margin:0 0 4px;color:#C8852A;font-size:11px;letter-spacing:2px;text-transform:uppercase;">Reference</p>
                    <p style="margin:0 0 20px;color:#663D22;font-size:22px;font-weight:bold;">#${data.bookingId}</p>
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8e0d8;">
                          <span style="color:#8a7060;font-size:13px;">Guest</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;font-weight:bold;">${data.guestName}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8e0d8;">
                          <span style="color:#8a7060;font-size:13px;">Email</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;">${data.guestEmail}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8e0d8;">
                          <span style="color:#8a7060;font-size:13px;">Room</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;font-weight:bold;">${data.roomName}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8e0d8;">
                          <span style="color:#8a7060;font-size:13px;">Check-in</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;">${formatDate(data.checkIn)}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8e0d8;">
                          <span style="color:#8a7060;font-size:13px;">Check-out</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;">${formatDate(data.checkOut)}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;">
                          <span style="color:#8a7060;font-size:13px;">Duration</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;">${n} night${n !== 1 ? "s" : ""}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <p style="margin:0;color:#5a4232;font-size:14px;line-height:1.6;">
                Log in to the admin panel to approve or reject this request.
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#F9F7F4;border-top:1px solid #e8e0d8;padding:20px 40px;text-align:center;">
              <p style="margin:0;color:#8a7060;font-size:12px;">
                El Aleph Retreat &mdash; Admin Notification &mdash; Argentina (UTC-3)
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: adminEmail,
      subject,
      html,
    });
    if (error) {
      logger.warn({ error, bookingId: data.bookingId }, "Resend API returned an error for admin alert email");
    } else {
      logger.info({ bookingId: data.bookingId, to: adminEmail }, "Admin new-booking alert sent");
    }
  } catch (err) {
    logger.error({ err, bookingId: data.bookingId }, "Failed to send admin alert email");
  }
}

export async function sendBookingRequestedEmail(data: BookingEmailData): Promise<void> {
  const n = nights(data.checkIn, data.checkOut);
  const subject = `We received your booking request — ${APP_NAME}`;
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#F9F7F4;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#F9F7F4;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <!-- Header -->
          <tr>
            <td style="background-color:#663D22;padding:32px 40px;text-align:center;">
              <p style="margin:0;color:#C8852A;font-size:13px;letter-spacing:3px;text-transform:uppercase;">El Aleph Retreat</p>
              <h1 style="margin:8px 0 0;color:#F9F7F4;font-size:26px;font-weight:normal;">Request Received</h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <p style="margin:0 0 24px;color:#3d2a1a;font-size:16px;line-height:1.6;">
                Dear ${data.guestName},
              </p>
              <p style="margin:0 0 24px;color:#5a4232;font-size:16px;line-height:1.6;">
                Thank you for your interest in El Aleph Retreat. We have received your booking request and will review it shortly. You will receive a confirmation once it has been approved.
              </p>
              <!-- Booking details box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#F9F7F4;border-left:4px solid #C8852A;border-radius:4px;margin:0 0 24px;">
                <tr>
                  <td style="padding:24px;">
                    <p style="margin:0 0 4px;color:#C8852A;font-size:11px;letter-spacing:2px;text-transform:uppercase;">Booking Reference</p>
                    <p style="margin:0 0 20px;color:#663D22;font-size:20px;font-weight:bold;">#${data.bookingId}</p>
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8e0d8;">
                          <span style="color:#8a7060;font-size:13px;">Room</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;font-weight:bold;">${data.roomName}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8e0d8;">
                          <span style="color:#8a7060;font-size:13px;">Check-in</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;">${formatDate(data.checkIn)}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8e0d8;">
                          <span style="color:#8a7060;font-size:13px;">Check-out</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;">${formatDate(data.checkOut)}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;">
                          <span style="color:#8a7060;font-size:13px;">Duration</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;">${n} night${n !== 1 ? "s" : ""}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <!-- Status badge -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
                <tr>
                  <td style="background-color:#fef9f0;border:1px solid #C8852A;border-radius:6px;padding:16px 20px;">
                    <p style="margin:0;color:#8a6020;font-size:14px;line-height:1.5;">
                      <strong>Status: Pending review</strong><br />
                      Our team will review your request and get back to you as soon as possible.
                    </p>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 24px;color:#5a4232;font-size:15px;line-height:1.6;">
                Please keep this email as a record of your request. If you have any questions, feel free to reach out.
              </p>
              <p style="margin:0;color:#5a4232;font-size:15px;line-height:1.6;">
                Warm regards,<br />
                <strong style="color:#663D22;">The El Aleph Team</strong>
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#F9F7F4;border-top:1px solid #e8e0d8;padding:24px 40px;text-align:center;">
              <p style="margin:0;color:#8a7060;font-size:12px;">
                El Aleph Retreat &mdash; Argentina (UTC-3)
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: data.guestEmail,
      subject,
      html,
    });
    if (error) {
      logger.warn({ error, bookingId: data.bookingId }, "Resend API returned an error for request email");
    } else {
      logger.info({ bookingId: data.bookingId, to: data.guestEmail }, "Booking request email sent");
    }
  } catch (err) {
    logger.error({ err, bookingId: data.bookingId }, "Failed to send booking request email");
  }
}

export async function sendBookingApprovedEmail(data: BookingEmailData): Promise<void> {
  const n = nights(data.checkIn, data.checkOut);
  const subject = `Your booking at ${APP_NAME} is confirmed`;
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#F9F7F4;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#F9F7F4;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <!-- Header -->
          <tr>
            <td style="background-color:#663D22;padding:32px 40px;text-align:center;">
              <p style="margin:0;color:#C8852A;font-size:13px;letter-spacing:3px;text-transform:uppercase;">El Aleph Retreat</p>
              <h1 style="margin:8px 0 0;color:#F9F7F4;font-size:26px;font-weight:normal;">Booking Confirmed</h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <p style="margin:0 0 24px;color:#3d2a1a;font-size:16px;line-height:1.6;">
                Dear ${data.guestName},
              </p>
              <p style="margin:0 0 24px;color:#5a4232;font-size:16px;line-height:1.6;">
                We are delighted to confirm your reservation at El Aleph Retreat. We look forward to welcoming you.
              </p>
              <!-- Booking details box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#F9F7F4;border-left:4px solid #C8852A;border-radius:4px;padding:0;margin:0 0 24px;">
                <tr>
                  <td style="padding:24px;">
                    <p style="margin:0 0 4px;color:#C8852A;font-size:11px;letter-spacing:2px;text-transform:uppercase;">Booking Reference</p>
                    <p style="margin:0 0 20px;color:#663D22;font-size:20px;font-weight:bold;">#${data.bookingId}</p>
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8e0d8;">
                          <span style="color:#8a7060;font-size:13px;">Room</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;font-weight:bold;">${data.roomName}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8e0d8;">
                          <span style="color:#8a7060;font-size:13px;">Check-in</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;">${formatDate(data.checkIn)}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8e0d8;">
                          <span style="color:#8a7060;font-size:13px;">Check-out</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;">${formatDate(data.checkOut)}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;">
                          <span style="color:#8a7060;font-size:13px;">Duration</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;">${n} night${n !== 1 ? "s" : ""}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 24px;color:#5a4232;font-size:15px;line-height:1.6;">
                If you have any questions, please don't hesitate to get in touch with us. We will be happy to assist you.
              </p>
              <p style="margin:0;color:#5a4232;font-size:15px;line-height:1.6;">
                Warm regards,<br />
                <strong style="color:#663D22;">The El Aleph Team</strong>
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#F9F7F4;border-top:1px solid #e8e0d8;padding:24px 40px;text-align:center;">
              <p style="margin:0;color:#8a7060;font-size:12px;">
                El Aleph Retreat &mdash; Argentina (UTC-3)
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: data.guestEmail,
      subject,
      html,
    });
    if (error) {
      logger.warn({ error, bookingId: data.bookingId }, "Resend API returned an error for approval email");
    } else {
      logger.info({ bookingId: data.bookingId, to: data.guestEmail }, "Booking approval email sent");
    }
  } catch (err) {
    logger.error({ err, bookingId: data.bookingId }, "Failed to send booking approval email");
  }
}

export async function sendBookingRejectedEmail(data: BookingEmailData): Promise<void> {
  const subject = `Update on your booking request at ${APP_NAME}`;
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#F9F7F4;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#F9F7F4;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <!-- Header -->
          <tr>
            <td style="background-color:#663D22;padding:32px 40px;text-align:center;">
              <p style="margin:0;color:#C8852A;font-size:13px;letter-spacing:3px;text-transform:uppercase;">El Aleph Retreat</p>
              <h1 style="margin:8px 0 0;color:#F9F7F4;font-size:26px;font-weight:normal;">Booking Update</h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <p style="margin:0 0 24px;color:#3d2a1a;font-size:16px;line-height:1.6;">
                Dear ${data.guestName},
              </p>
              <p style="margin:0 0 24px;color:#5a4232;font-size:16px;line-height:1.6;">
                Thank you for your interest in staying at El Aleph Retreat. Unfortunately, we are unable to accommodate your booking request for the following dates.
              </p>
              <!-- Booking details box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#F9F7F4;border-left:4px solid #8a7060;border-radius:4px;margin:0 0 24px;">
                <tr>
                  <td style="padding:24px;">
                    <p style="margin:0 0 4px;color:#8a7060;font-size:11px;letter-spacing:2px;text-transform:uppercase;">Booking Reference</p>
                    <p style="margin:0 0 20px;color:#663D22;font-size:20px;font-weight:bold;">#${data.bookingId}</p>
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8e0d8;">
                          <span style="color:#8a7060;font-size:13px;">Room</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;font-weight:bold;">${data.roomName}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8e0d8;">
                          <span style="color:#8a7060;font-size:13px;">Requested check-in</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;">${formatDate(data.checkIn)}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;">
                          <span style="color:#8a7060;font-size:13px;">Requested check-out</span>
                          <span style="float:right;color:#3d2a1a;font-size:14px;">${formatDate(data.checkOut)}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 24px;color:#5a4232;font-size:15px;line-height:1.6;">
                We encourage you to check our availability calendar for other dates that may work for you. We hope to have the opportunity to welcome you at a future time.
              </p>
              <p style="margin:0;color:#5a4232;font-size:15px;line-height:1.6;">
                Warm regards,<br />
                <strong style="color:#663D22;">The El Aleph Team</strong>
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#F9F7F4;border-top:1px solid #e8e0d8;padding:24px 40px;text-align:center;">
              <p style="margin:0;color:#8a7060;font-size:12px;">
                El Aleph Retreat &mdash; Argentina (UTC-3)
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: data.guestEmail,
      subject,
      html,
    });
    if (error) {
      logger.warn({ error, bookingId: data.bookingId }, "Resend API returned an error for rejection email");
    } else {
      logger.info({ bookingId: data.bookingId, to: data.guestEmail }, "Booking rejection email sent");
    }
  } catch (err) {
    logger.error({ err, bookingId: data.bookingId }, "Failed to send booking rejection email");
  }
}
