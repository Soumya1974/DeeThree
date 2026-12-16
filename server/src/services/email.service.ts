import resend from "../shared/config/resend";

export const sendVerificationEmail = async (
    email: string,
    otp: string
): Promise<string> => {

    const { data, error } = await resend.emails.send({
        from: process.env.EMAIL_FROM!,
        to: email,
        subject: "Verify your email address",   
        html: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0; padding:0; background-color:#ffffff; font-family:Roboto, Helvetica, Arial, sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
            <td align="center" style="padding:32px 16px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px; border:1px solid #dadce0; border-radius:8px;">
                    <tr>
                        <td align="center" style="padding:36px 32px 20px; border-bottom:1px solid #dadce0;">
                            <div style="font-size:24px; font-weight:600; color:#22c55e; margin-bottom:16px;">Constant</div>
                            <div style="font-size:22px; line-height:30px; color:#202124;">Verify your email address</div>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:24px 32px 32px; font-size:14px; line-height:22px; color:#3c4043;">
                            <p style="margin:0;">Use the following code to verify your email address for your Constant account:</p>

                            <div style="margin:28px 0; text-align:center; font-size:34px; line-height:42px; font-weight:600; letter-spacing:8px; color:#22c55e;">${otp}</div>

                            <p style="margin:0 0 16px;">This code will expire in <strong>5 minutes</strong>. Don't share it with anyone.</p>
                            <p style="margin:0;">If you didn't request this code, you can safely ignore this email.</p>
                            <p style="margin:24px 0 0;">Thanks,<br>The Constant team</p>
                        </td>
                    </tr>
                </table>
                <p style="margin:16px 0 0; font-size:11px; line-height:16px; color:#70757a;">
                    This is an automated message from Constant. Please do not reply.
                </p>
            </td>
        </tr>
    </table>
</body>
</html>
        `,
        text: `Verify your email address

Your Constant verification code is: ${otp}

This code will expire in 5 minutes. Don't share it with anyone.
If you didn't request this code, you can safely ignore this email.

The Constant team`
    });

    if (error) {
        throw new Error(error.message);
    }

    if (!data?.id) {
        throw new Error("Email sending was not confirmed");
    }

    return data.id;
};