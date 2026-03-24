// services/emailService.js
const nodemailer = require('nodemailer');

// Create reusable transporter
const createTransporter = () => {
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });
};

// Base email template with WorkHive branding
const getBaseTemplate = (content, preheader = '') => {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>WorkHive</title>
    <!--[if mso]>
    <style type="text/css">
        table { border-collapse: collapse; }
        .button { padding: 12px 24px !important; }
    </style>
    <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
    <!-- Preheader text -->
    <div style="display: none; max-height: 0; overflow: hidden;">
        ${preheader}
    </div>
    
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f3f4f6;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width: 600px; width: 100%;">
                    
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); padding: 32px 40px; border-radius: 16px 16px 0 0;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td>
                                        <h1 style="margin: 0; font-size: 28px; font-weight: 700; color: #ffffff; letter-spacing: -0.5px;">
                                            🏠 WorkHive
                                        </h1>
                                        <p style="margin: 8px 0 0 0; font-size: 14px; color: rgba(255,255,255,0.8);">
                                            Your trusted home services platform
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    
                    <!-- Main Content -->
                    <tr>
                        <td style="background-color: #ffffff; padding: 40px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">
                            ${content}
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="padding: 32px 40px; text-align: center;">
                            <p style="margin: 0 0 8px 0; font-size: 14px; color: #6b7280;">
                                © ${new Date().getFullYear()} WorkHive. All rights reserved.
                            </p>
                            <p style="margin: 0; font-size: 12px; color: #9ca3af;">
                                This email was sent by WorkHive. If you have questions, contact us at support@workhive.com
                            </p>
                        </td>
                    </tr>
                    
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `;
};

// Button component
const getButton = (text, url, color = '#2563eb') => {
    return `
        <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 24px 0;">
            <tr>
                <td style="background-color: ${color}; border-radius: 8px;">
                    <a href="${url}" target="_blank" style="display: inline-block; padding: 14px 28px; font-size: 16px; font-weight: 600; color: #ffffff; text-decoration: none;">
                        ${text}
                    </a>
                </td>
            </tr>
        </table>
    `;
};

// Info box component
const getInfoBox = (items, bgColor = '#f0f9ff', borderColor = '#bae6fd') => {
    const itemsHtml = items.map(item => `
        <tr>
            <td style="padding: 8px 0; border-bottom: 1px solid ${borderColor};">
                <span style="color: #6b7280; font-size: 14px;">${item.label}</span>
            </td>
            <td style="padding: 8px 0; border-bottom: 1px solid ${borderColor}; text-align: right;">
                <span style="color: #1f2937; font-size: 14px; font-weight: 600;">${item.value}</span>
            </td>
        </tr>
    `).join('');

    return `
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: ${bgColor}; border-radius: 12px; margin: 20px 0;">
            <tr>
                <td style="padding: 20px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                        ${itemsHtml}
                    </table>
                </td>
            </tr>
        </table>
    `;
};

// Status badge component
const getStatusBadge = (status, type = 'default') => {
    const colors = {
        success: { bg: '#dcfce7', text: '#166534' },
        warning: { bg: '#fef3c7', text: '#92400e' },
        error: { bg: '#fee2e2', text: '#991b1b' },
        info: { bg: '#dbeafe', text: '#1e40af' },
        default: { bg: '#f3f4f6', text: '#374151' }
    };
    const color = colors[type] || colors.default;

    return `<span style="display: inline-block; padding: 6px 12px; background-color: ${color.bg}; color: ${color.text}; border-radius: 20px; font-size: 13px; font-weight: 600;">${status}</span>`;
};

// ============================================
// EMAIL TEMPLATES
// ============================================

// 1. User Welcome Email
const userWelcomeTemplate = (data) => {
    const content = `
        <h2 style="margin: 0 0 16px 0; font-size: 24px; font-weight: 700; color: #1f2937;">
            Welcome to WorkHive! 🎉
        </h2>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Hi <strong>${data.name}</strong>,
        </p>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Thank you for joining WorkHive! We're excited to have you on board. You can now browse our wide range of home services and book trusted professionals for all your needs.
        </p>
        
        <div style="background-color: #f0fdf4; border-radius: 12px; padding: 24px; margin: 24px 0;">
            <h3 style="margin: 0 0 16px 0; font-size: 18px; color: #166534;">What you can do:</h3>
            <ul style="margin: 0; padding-left: 20px; color: #4b5563;">
                <li style="margin-bottom: 8px;">Browse professional home services</li>
                <li style="margin-bottom: 8px;">Book services at your convenience</li>
                <li style="margin-bottom: 8px;">Track your bookings in real-time</li>
                <li style="margin-bottom: 8px;">Rate and review service providers</li>
            </ul>
        </div>
        
        ${getButton('Start Exploring Services', `${process.env.FRONTEND_URL}/instant-services`)}
        
        <p style="margin: 24px 0 0 0; font-size: 14px; color: #6b7280;">
            Need help? Our support team is always here for you.
        </p>
    `;

    return getBaseTemplate(content, `Welcome to WorkHive, ${data.name}! Start exploring our services.`);
};

// 2. Work Seeker Registration Email
const workSeekerRegistrationTemplate = (data) => {
    const content = `
        <h2 style="margin: 0 0 16px 0; font-size: 24px; font-weight: 700; color: #1f2937;">
            Application Received! 📋
        </h2>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Hi <strong>${data.name}</strong>,
        </p>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Thank you for applying to become a service provider on WorkHive! We've received your application and our team will review it shortly.
        </p>
        
        ${getInfoBox([
        { label: 'Application ID', value: data.applicationId || 'N/A' },
        { label: 'Email', value: data.email },
        { label: 'Services', value: data.services || 'N/A' },
        { label: 'Status', value: getStatusBadge('Pending Review', 'warning') }
    ], '#fffbeb', '#fde68a')}
        
        <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; margin: 24px 0; border-radius: 0 8px 8px 0;">
            <p style="margin: 0; font-size: 14px; color: #92400e;">
                <strong>⏱️ What's next?</strong><br>
                Our team typically reviews applications within 24-48 hours. We'll notify you via email once a decision has been made.
            </p>
        </div>
        
        <p style="margin: 24px 0 0 0; font-size: 14px; color: #6b7280;">
            If you have any questions, please contact our support team.
        </p>
    `;

    return getBaseTemplate(content, `Your WorkHive service provider application has been received.`);
};

// 3. Work Seeker Approved Email
const workSeekerApprovedTemplate = (data) => {
    const content = `
        <div style="text-align: center; margin-bottom: 24px;">
            <div style="display: inline-block; background-color: #dcfce7; border-radius: 50%; padding: 16px; margin-bottom: 16px;">
                <span style="font-size: 40px;">✅</span>
            </div>
            <h2 style="margin: 0 0 8px 0; font-size: 24px; font-weight: 700; color: #166534;">
                Congratulations! You're Approved!
            </h2>
        </div>
        
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Hi <strong>${data.name}</strong>,
        </p>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Great news! Your application to become a service provider on WorkHive has been approved. You can now start accepting jobs and earning money!
        </p>
        
        <div style="background-color: #f0fdf4; border-radius: 12px; padding: 24px; margin: 24px 0;">
            <h3 style="margin: 0 0 16px 0; font-size: 18px; color: #166534;">🚀 Get started:</h3>
            <ol style="margin: 0; padding-left: 20px; color: #4b5563;">
                <li style="margin-bottom: 12px;">Log in to your dashboard</li>
                <li style="margin-bottom: 12px;">Complete your profile with a great photo</li>
                <li style="margin-bottom: 12px;">Set your availability</li>
                <li style="margin-bottom: 12px;">Start receiving job assignments</li>
            </ol>
        </div>
        
        ${getButton('Go to Dashboard', `${process.env.FRONTEND_URL}/workseeker/dashboard`, '#16a34a')}
        
        <p style="margin: 24px 0 0 0; font-size: 14px; color: #6b7280;">
            Welcome to the WorkHive family! 🎊
        </p>
    `;

    return getBaseTemplate(content, `Congratulations ${data.name}! Your WorkHive application has been approved.`);
};

// 4. Work Seeker Rejected Email
const workSeekerRejectedTemplate = (data) => {
    const content = `
        <h2 style="margin: 0 0 16px 0; font-size: 24px; font-weight: 700; color: #1f2937;">
            Application Update
        </h2>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Hi <strong>${data.name}</strong>,
        </p>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Thank you for your interest in becoming a service provider on WorkHive. After careful review, we regret to inform you that we are unable to approve your application at this time.
        </p>
        
        ${data.reason ? `
        <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 16px; margin: 24px 0; border-radius: 0 8px 8px 0;">
            <p style="margin: 0; font-size: 14px; color: #991b1b;">
                <strong>Reason:</strong><br>
                ${data.reason}
            </p>
        </div>
        ` : ''}
        
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            This decision doesn't reflect on your abilities. You're welcome to reapply in the future after addressing the feedback above.
        </p>
        
        <p style="margin: 24px 0 0 0; font-size: 14px; color: #6b7280;">
            If you have questions about this decision, please contact our support team.
        </p>
    `;

    return getBaseTemplate(content, `Update on your WorkHive service provider application.`);
};

// 5. Booking Confirmation Email (to User)
const bookingConfirmationTemplate = (data) => {
    const itemsHtml = data.items?.map(item => `
        <tr>
            <td style="padding: 12px 0; border-bottom: 1px solid #e5e7eb;">
                <strong style="color: #1f2937;">${item.serviceTitle}</strong><br>
                <span style="font-size: 14px; color: #6b7280;">${item.subServiceName}</span>
            </td>
            <td style="padding: 12px 0; border-bottom: 1px solid #e5e7eb; text-align: right;">
                <span style="color: #1f2937;">₹${item.price} × ${item.quantity}</span>
            </td>
        </tr>
    `).join('') || '';

    const content = `
        <h2 style="margin: 0 0 16px 0; font-size: 24px; font-weight: 700; color: #1f2937;">
            Booking Confirmed! 🎉
        </h2>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Hi <strong>${data.userName}</strong>,
        </p>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Your booking has been confirmed! Here are the details:
        </p>
        
        ${getInfoBox([
        { label: 'Booking ID', value: `#${data.bookingId?.slice(-8).toUpperCase() || 'N/A'}` },
        { label: 'Scheduled Date', value: data.scheduledDate },
        { label: 'Time Slot', value: data.scheduledTime },
        { label: 'Status', value: getStatusBadge('Confirmed', 'success') }
    ])}
        
        <h3 style="margin: 24px 0 16px 0; font-size: 18px; color: #1f2937;">Services Booked:</h3>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            ${itemsHtml}
            <tr>
                <td style="padding: 12px 0;"><strong>Subtotal</strong></td>
                <td style="padding: 12px 0; text-align: right;">₹${data.subtotal}</td>
            </tr>
            <tr>
                <td style="padding: 12px 0;"><strong>Taxes</strong></td>
                <td style="padding: 12px 0; text-align: right;">₹${data.taxes}</td>
            </tr>
            <tr style="background-color: #f0f9ff;">
                <td style="padding: 16px 12px;"><strong style="font-size: 18px;">Total</strong></td>
                <td style="padding: 16px 12px; text-align: right;"><strong style="font-size: 18px; color: #2563eb;">₹${data.total}</strong></td>
            </tr>
        </table>
        
        <div style="background-color: #f8fafc; border-radius: 12px; padding: 20px; margin: 24px 0;">
            <h4 style="margin: 0 0 12px 0; font-size: 16px; color: #1f2937;">📍 Service Address:</h4>
            <p style="margin: 0; color: #4b5563;">${data.address}</p>
            <p style="margin: 8px 0 0 0; color: #4b5563;">📞 ${data.phone}</p>
        </div>
        
        ${getButton('View Booking Details', `${process.env.FRONTEND_URL}/dashboard`)}
        
        <p style="margin: 24px 0 0 0; font-size: 14px; color: #6b7280;">
            A service provider will be assigned to your booking soon. We'll notify you when someone is on their way!
        </p>
    `;

    return getBaseTemplate(content, `Your WorkHive booking #${data.bookingId?.slice(-8).toUpperCase()} is confirmed!`);
};

// 6. Payment Success Email
const paymentSuccessTemplate = (data) => {
    const content = `
        <div style="text-align: center; margin-bottom: 24px;">
            <div style="display: inline-block; background-color: #dcfce7; border-radius: 50%; padding: 16px; margin-bottom: 16px;">
                <span style="font-size: 40px;">💳</span>
            </div>
            <h2 style="margin: 0 0 8px 0; font-size: 24px; font-weight: 700; color: #166534;">
                Payment Successful!
            </h2>
        </div>
        
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Hi <strong>${data.userName}</strong>,
        </p>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Your payment has been successfully processed. Here are the details:
        </p>
        
        ${getInfoBox([
        { label: 'Transaction ID', value: data.transactionId || data.merchantOrderId },
        { label: 'Amount Paid', value: `₹${data.amount}` },
        { label: 'Payment Method', value: data.paymentMode || 'Online' },
        { label: 'Date', value: new Date().toLocaleDateString('en-IN', { dateStyle: 'long' }) },
        { label: 'Status', value: getStatusBadge('Paid', 'success') }
    ], '#f0fdf4', '#bbf7d0')}
        
        ${getButton('View Order', `${process.env.FRONTEND_URL}/dashboard`, '#16a34a')}
        
        <p style="margin: 24px 0 0 0; font-size: 14px; color: #6b7280;">
            Thank you for choosing WorkHive! A receipt has been saved to your account.
        </p>
    `;

    return getBaseTemplate(content, `Payment of ₹${data.amount} received successfully!`);
};

// 7. Payment Failed Email
const paymentFailedTemplate = (data) => {
    const content = `
        <div style="text-align: center; margin-bottom: 24px;">
            <div style="display: inline-block; background-color: #fee2e2; border-radius: 50%; padding: 16px; margin-bottom: 16px;">
                <span style="font-size: 40px;">❌</span>
            </div>
            <h2 style="margin: 0 0 8px 0; font-size: 24px; font-weight: 700; color: #991b1b;">
                Payment Failed
            </h2>
        </div>
        
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Hi <strong>${data.userName}</strong>,
        </p>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Unfortunately, your payment could not be processed. Don't worry - your booking is saved and you can try again.
        </p>
        
        ${getInfoBox([
        { label: 'Order ID', value: data.merchantOrderId },
        { label: 'Amount', value: `₹${data.amount}` },
        { label: 'Status', value: getStatusBadge('Failed', 'error') }
    ], '#fef2f2', '#fecaca')}
        
        <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 16px; margin: 24px 0; border-radius: 0 8px 8px 0;">
            <p style="margin: 0; font-size: 14px; color: #92400e;">
                <strong>💡 Tips:</strong><br>
                • Check your card/bank balance<br>
                • Ensure your payment details are correct<br>
                • Try a different payment method
            </p>
        </div>
        
        ${getButton('Retry Payment', `${process.env.FRONTEND_URL}/dashboard`, '#ef4444')}
        
        <p style="margin: 24px 0 0 0; font-size: 14px; color: #6b7280;">
            If the issue persists, please contact our support team.
        </p>
    `;

    return getBaseTemplate(content, `Your payment for order ${data.merchantOrderId} could not be processed.`);
};

// 8. Job Assigned Email (to Work Seeker)
const jobAssignedTemplate = (data) => {
    const content = `
        <div style="text-align: center; margin-bottom: 24px;">
            <div style="display: inline-block; background-color: #dbeafe; border-radius: 50%; padding: 16px; margin-bottom: 16px;">
                <span style="font-size: 40px;">🔔</span>
            </div>
            <h2 style="margin: 0 0 8px 0; font-size: 24px; font-weight: 700; color: #1e40af;">
                New Job Assigned!
            </h2>
        </div>
        
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Hi <strong>${data.workSeekerName}</strong>,
        </p>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            You've been assigned a new job! Please review the details below and prepare for the service.
        </p>
        
        ${getInfoBox([
        { label: 'Booking ID', value: `#${data.bookingId?.slice(-8).toUpperCase()}` },
        { label: 'Service Date', value: data.scheduledDate },
        { label: 'Time Slot', value: data.scheduledTime },
        { label: 'Customer', value: data.customerName },
        { label: 'Phone', value: data.customerPhone }
    ])}
        
        <div style="background-color: #f8fafc; border-radius: 12px; padding: 20px; margin: 24px 0;">
            <h4 style="margin: 0 0 12px 0; font-size: 16px; color: #1f2937;">📍 Service Location:</h4>
            <p style="margin: 0; color: #4b5563;">${data.address}</p>
        </div>
        
        <h3 style="margin: 24px 0 16px 0; font-size: 18px; color: #1f2937;">Services to Perform:</h3>
        <ul style="margin: 0; padding-left: 20px; color: #4b5563;">
            ${data.services?.map(s => `<li style="margin-bottom: 8px;">${s}</li>`).join('') || '<li>Service details in your dashboard</li>'}
        </ul>
        
        ${getButton('View Job Details', `${process.env.FRONTEND_URL}/workseeker/dashboard`)}
        
        <p style="margin: 24px 0 0 0; font-size: 14px; color: #6b7280;">
            Please arrive on time and provide excellent service! 💪
        </p>
    `;

    return getBaseTemplate(content, `New job assigned! Service on ${data.scheduledDate}`);
};

// 8.1 Job Assigned with OTP Email (to User)
const jobAssignedWithOtpTemplate = (data) => {
    const content = `
        <div style="text-align: center; margin-bottom: 24px;">
            <div style="display: inline-block; background-color: #dbeafe; border-radius: 50%; padding: 16px; margin-bottom: 16px;">
                <span style="font-size: 40px;">👷</span>
            </div>
            <h2 style="margin: 0 0 8px 0; font-size: 24px; font-weight: 700; color: #1e40af;">
                Professional Assigned!
            </h2>
        </div>
        
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Hi <strong>${data.userName}</strong>,
        </p>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            A service provider has been assigned to your booking. Please share the OTP below with them when they arrive to start the job.
        </p>
        
        <div style="background-color: #eff6ff; border: 2px dashed #3b82f6; border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center;">
            <p style="margin: 0 0 8px 0; font-size: 14px; color: #1e40af; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">Start Job OTP</p>
            <p style="margin: 0; font-size: 32px; font-weight: 800; color: #1e3a8a; letter-spacing: 4px;">${data.otp}</p>
        </div>
        
        ${getInfoBox([
        { label: 'Booking ID', value: `#${data.bookingId?.slice(-8).toUpperCase()}` },
        { label: 'Professional', value: data.workSeekerName },
        { label: 'Phone', value: data.workSeekerPhone },
        { label: 'Scheduled Date', value: data.scheduledDate },
        { label: 'Time Slot', value: data.scheduledTime }
    ])}
        
        <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 16px; margin: 24px 0; border-radius: 0 8px 8px 0;">
            <p style="margin: 0; font-size: 14px; color: #92400e;">
                <strong>⚠️ Important:</strong><br>
                Only share this OTP when the professional has arrived at your location and is ready to start work.
            </p>
        </div>
        
        ${getButton('View Booking', `${process.env.FRONTEND_URL}/dashboard`)}
    `;

    return getBaseTemplate(content, `Your Service OTP: ${data.otp} - Professional Assigned`);
};
// 10. Booking Cancelled Email
const bookingCancelledTemplate = (data) => {
    const content = `
        <h2 style="margin: 0 0 16px 0; font-size: 24px; font-weight: 700; color: #1f2937;">
            Booking Cancelled
        </h2>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Hi <strong>${data.userName}</strong>,
        </p>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Your booking has been cancelled as requested. Here are the details:
        </p>
        
        ${getInfoBox([
        { label: 'Booking ID', value: `#${data.bookingId?.slice(-8).toUpperCase()}` },
        { label: 'Original Date', value: data.scheduledDate },
        { label: 'Amount', value: `₹${data.total}` },
        { label: 'Status', value: getStatusBadge('Cancelled', 'error') }
    ], '#fef2f2', '#fecaca')}
        
        ${data.refundInfo ? `
        <div style="background-color: #f0fdf4; border-left: 4px solid #22c55e; padding: 16px; margin: 24px 0; border-radius: 0 8px 8px 0;">
            <p style="margin: 0; font-size: 14px; color: #166534;">
                <strong>💰 Refund Information:</strong><br>
                ${data.refundInfo}
            </p>
        </div>
        ` : ''}
        
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            We're sorry to see this booking cancelled. If you'd like to book again, we're here to help!
        </p>
        
        ${getButton('Book Again', `${process.env.FRONTEND_URL}/instant-services`)}
    `;

    return getBaseTemplate(content, `Your booking #${data.bookingId?.slice(-8).toUpperCase()} has been cancelled.`);
};

// 11. Agent Invitation Email
const agentInvitationTemplate = (data) => {
    const content = `
        <h2 style="margin: 0 0 16px 0; font-size: 24px; font-weight: 700; color: #1f2937;">
            Join WorkHive as an Agent! 🤝
        </h2>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Hi there,
        </p>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            You've been invited to join WorkHive as an Agent. As an agent, you can onboard service providers and help grow our network.
        </p>
        
        <div style="background-color: #f0f9ff; border-left: 4px solid #3b82f6; padding: 16px; margin: 24px 0; border-radius: 0 8px 8px 0;">
            <p style="margin: 0; font-size: 14px; color: #1e40af;">
                <strong>Invitation expires in 48 hours.</strong><br>
                Please complete your registration before the link expires.
            </p>
        </div>
        
        ${getButton('Accept Invitation', data.inviteLink)}
        
        <p style="margin: 24px 0 0 0; font-size: 14px; color: #6b7280;">
            If you didn't expect this invitation, you can safely ignore this email.
        </p>
    `;

    return getBaseTemplate(content, `You've been invited to join WorkHive as an Agent.`);
};

// 12. Booking Assigned to Provider Email
const bookingAssignedTemplate = (data) => {
    const content = `
        <h2 style="margin: 0 0 16px 0; font-size: 24px; font-weight: 700; color: #1f2937;">
            New Job Assigned! 📋
        </h2>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            Hi ${data.providerName},
        </p>
        <p style="margin: 0 0 24px 0; font-size: 16px; color: #4b5563; line-height: 1.6;">
            A new job has been assigned to you. Please review the details below and prepare accordingly.
        </p>
        
        <div style="background-color: #f9fafb; border-radius: 12px; padding: 24px; margin: 24px 0;">
            <h3 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: #374151;">
                Job Details
            </h3>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                    <td style="padding: 8px 0; border-bottom: 1px solid #e5e7eb;">
                        <span style="color: #6b7280; font-size: 14px;">Booking ID</span>
                    </td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #e5e7eb; text-align: right;">
                        <span style="color: #1f2937; font-size: 14px; font-weight: 600;">#${data.bookingId?.slice(-8).toUpperCase()}</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 8px 0; border-bottom: 1px solid #e5e7eb;">
                        <span style="color: #6b7280; font-size: 14px;">Customer</span>
                    </td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #e5e7eb; text-align: right;">
                        <span style="color: #1f2937; font-size: 14px; font-weight: 600;">${data.customerName || 'Customer'}</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 8px 0; border-bottom: 1px solid #e5e7eb;">
                        <span style="color: #6b7280; font-size: 14px;">Services</span>
                    </td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #e5e7eb; text-align: right;">
                        <span style="color: #1f2937; font-size: 14px;">${data.services}</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 8px 0; border-bottom: 1px solid #e5e7eb;">
                        <span style="color: #6b7280; font-size: 14px;">Date & Time</span>
                    </td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #e5e7eb; text-align: right;">
                        <span style="color: #1f2937; font-size: 14px; font-weight: 600;">${data.scheduledDate} at ${data.scheduledTime}</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 8px 0;">
                        <span style="color: #6b7280; font-size: 14px;">Address</span>
                    </td>
                    <td style="padding: 8px 0; text-align: right;">
                        <span style="color: #1f2937; font-size: 14px;">${data.address}</span>
                    </td>
                </tr>
            </table>
        </div>
        
        <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; margin: 24px 0; border-radius: 0 8px 8px 0;">
            <p style="margin: 0; font-size: 14px; color: #92400e;">
                <strong>Important:</strong> Please arrive on time and request the OTP from the customer to start the job.
            </p>
        </div>
        
        ${getButton('View Dashboard', `${process.env.FRONTEND_URL}/workseeker/dashboard`, '#10b981')}
    `;

    return getBaseTemplate(content, `New job assigned - Booking #${data.bookingId?.slice(-8).toUpperCase()}`);
};

// ============================================
// SEND EMAIL FUNCTION
// ============================================

const sendEmail = async (to, subject, htmlContent) => {
    try {
        // Check if email is configured
        if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
            console.log('Email not configured. Skipping email send to:', to);
            console.log('Subject:', subject);
            return { success: false, message: 'Email not configured' };
        }

        const transporter = createTransporter();

        const mailOptions = {
            from: process.env.EMAIL_FROM || `WorkHive <${process.env.SMTP_USER}>`,
            to,
            subject,
            html: htmlContent
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent successfully:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Email send error:', error);
        return { success: false, error: error.message };
    }
};

// ============================================
// EXPORTED FUNCTIONS
// ============================================

module.exports = {
    // User emails
    sendWelcomeEmail: async (email, data) => {
        return sendEmail(email, 'Welcome to WorkHive! 🎉', userWelcomeTemplate(data));
    },

    // Agent emails
    sendAgentInvitationEmail: async (email, data) => {
        return sendEmail(email, 'Invitation to join WorkHive as Agent', agentInvitationTemplate(data));
    },

    sendBookingAssignedEmail: async (email, data) => {
        return sendEmail(email, `New Job Assigned - #${data.bookingId?.slice(-8).toUpperCase()}`, bookingAssignedTemplate(data));
    },

    // Work Seeker emails
    sendWorkSeekerRegistrationEmail: async (email, data) => {
        return sendEmail(email, 'Application Received - WorkHive', workSeekerRegistrationTemplate(data));
    },

    sendWorkSeekerApprovedEmail: async (email, data) => {
        return sendEmail(email, '🎉 Congratulations! Your WorkHive Application is Approved', workSeekerApprovedTemplate(data));
    },

    sendWorkSeekerRejectedEmail: async (email, data) => {
        return sendEmail(email, 'Application Update - WorkHive', workSeekerRejectedTemplate(data));
    },

    // Booking emails
    sendBookingConfirmationEmail: async (email, data) => {
        return sendEmail(email, `Booking Confirmed! #${data.bookingId?.slice(-8).toUpperCase()}`, bookingConfirmationTemplate(data));
    },

    sendBookingCancelledEmail: async (email, data) => {
        return sendEmail(email, `Booking Cancelled - #${data.bookingId?.slice(-8).toUpperCase()}`, bookingCancelledTemplate(data));
    },

    // Payment emails
    sendPaymentSuccessEmail: async (email, data) => {
        return sendEmail(email, '✅ Payment Successful - WorkHive', paymentSuccessTemplate(data));
    },

    sendPaymentFailedEmail: async (email, data) => {
        return sendEmail(email, '❌ Payment Failed - WorkHive', paymentFailedTemplate(data));
    },

    // Job emails
    sendJobAssignedEmail: async (email, data) => {
        return sendEmail(email, '🔔 New Job Assigned - WorkHive', jobAssignedTemplate(data));
    },

    sendJobAssignedWithOtpEmail: async (email, data) => {
        return sendEmail(email, `Your Service OTP: ${data.otp} - Professional Assigned`, jobAssignedWithOtpTemplate(data));
    },

    sendJobCompletedEmail: async (email, data) => {
        return sendEmail(email, '✨ Service Completed - WorkHive', jobCompletedTemplate(data));
    },

    // Generic email sender
    sendEmail
};
