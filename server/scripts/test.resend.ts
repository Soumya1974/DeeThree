import "dotenv/config";
import { randomInt } from "node:crypto";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const testEmail = async () => {
    const otp = randomInt(100000, 1000000).toString();

    const { data, error } = await resend.emails.send({
        from: process.env.EMAIL_FROM!,
        to: process.env.TEST_EMAIL!,
        subject: "Verify your email address",
        html: `
            <div style="font-family:Roboto, Helvetica, Arial, sans-serif; font-size:14px; line-height:22px; color:#3c4043;">
                <p style="font-size:20px; font-weight:600; color:#22c55e;">Constant</p>
                <p>Use the following code to verify your email address:</p>
                <p style="font-size:32px; line-height:40px; font-weight:600; letter-spacing:6px; color:#22c55e;">${otp}</p>
                <p>This code expires in 5 minutes.</p>
                <p>If you didn't request this, you can ignore this email.</p>
            </div>
        `,
        text: `Your Constant verification code is: ${otp}

This code expires in 5 minutes.
If you didn't request this, you can ignore this email.`
    });

    if (error) {
        console.error("Email failed:", error);
        return;
    }

    console.log("Email accepted:", data?.id);
    console.log("Test OTP:", otp);
};

testEmail().catch(console.error);