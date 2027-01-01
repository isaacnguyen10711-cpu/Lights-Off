using MailKit;
using MailKit.Security;
using MimeKit;
using Microsoft.AspNetCore.Identity;
using Lights_Off.Models;

namespace Lights_Off.Services.EmailService
{
    public class Mailer : IEmailSender<User>
    {
        private readonly SmtpSettings _smtpSettings;
        private readonly IConfiguration _configuration;
        private readonly ILogger<Mailer> _logger;

        public Mailer(SmtpSettings smtpSettings, IConfiguration configuration, ILogger<Mailer> logger)
        {
            _smtpSettings = smtpSettings;
            _configuration = configuration;
            _logger = logger;

        }

        // sends a confirmation link to the user's email address
        public async Task SendConfirmationLinkAsync(User user, string email, string confirmationLink)
        {
            // identity's link opens a plain text page on the backend, so redirect it to our confirm-email 
            var subject = "Confirm your Lights Off account";

            // Decode the confirmation link to ensure it is properly formatted for the frontend
            var decodedLink = System.Net.WebUtility.HtmlDecode(confirmationLink);
            // Extract the query string from the decoded link to get the userId and code
            var queryString = decodedLink.Substring(decodedLink.IndexOf('?'));   

            var link = $"{_configuration["Frontend:Url"]}/confirm-email{queryString}";

            var name = user.DisplayName ?? "there";

            var body = $"<p>Hi {System.Net.WebUtility.HtmlEncode(name)},</p>"
                + "<p>Thanks for signing up to Lights Off, the sleep tracker. Confirm your email to start logging your sleep:</p>"
                + $"<p><a href=\"{link}\">Confirm my email</a></p>"
                + "<p>You got this email because someone signed up with this address. If it wasn't you, you can ignore it.</p>"
                + "<p>Lights Off<br>www.lightsoff.it.com</p>";

            // same message without the html
            var textBody = $"Hi {name},\n\n"
                + "Thanks for signing up to Lights Off, the sleep tracker. Confirm your email to start logging your sleep:\n\n"
                + $"{link}\n\n"
                + "You got this email because someone signed up with this address. If it wasn't you, you can ignore it.\n\n"
                + "Lights Off\nwww.lightsoff.it.com";

            await SendEmailAsync(email, subject, body, textBody);
        }

        // sends a password reset code to the user's email address and redirects them to the frontend reset password page with the code and email as query parameters
        public async Task SendPasswordResetCodeAsync(User user, string email, string resetCode)
        {
            var subject = "Reset your Lights Off password";

            var link = $"{_configuration["Frontend:Url"]}/reset-password"
                + $"?email={Uri.EscapeDataString(email)}&code={Uri.EscapeDataString(resetCode)}";

            var body = "<p>Hi,</p>"
                + "<p>Someone asked to reset the password for your Lights Off account. Pick a new one here:</p>"
                + $"<p><a href=\"{link}\">Reset my password</a></p>"
                + "<p>If you didn't ask for this, you can ignore this email and your password stays the same.</p>"
                + "<p>Lights Off<br>www.lightsoff.it.com</p>";

            // same message without the html
            var textBody = "Hi,\n\n"
                + "Someone asked to reset the password for your Lights Off account. Pick a new one here:\n\n"
                + $"{link}\n\n"
                + "If you didn't ask for this, you can ignore this email and your password stays the same.\n\n"
                + "Lights Off\nwww.lightsoff.it.com";

            await SendEmailAsync(email, subject, body, textBody);
        }

        // Required by the interface, but not used in this implementation
        public async Task SendPasswordResetLinkAsync(User user, string email, string resetLink)
        {
            var subject = "Reset your password";
            var body = $"<p>Hi {System.Net.WebUtility.HtmlEncode(user.DisplayName ?? "there")},</p><p>You can reset your password by clicking the link below:</p><p><a href='{resetLink}'>Reset Password</a></p>";
            var textBody = $"You can reset your password here: {resetLink}";
            await SendEmailAsync(email, subject, body, textBody);
        }

        private async Task SendEmailAsync(string email, string subject, string body, string textBody)
        {
            try
            {
                var message = new MimeMessage();
                message.From.Add(new MailboxAddress(_smtpSettings.SenderName, _smtpSettings.SenderEmail));
                message.To.Add(MailboxAddress.Parse(email));
                message.Subject = subject;
                // send both versions, spam filters don't like html only
                message.Body = new BodyBuilder
                {
                    HtmlBody = body,
                    TextBody = textBody
                }.ToMessageBody();

                using (var client = new MailKit.Net.Smtp.SmtpClient())
                {

                    await client.ConnectAsync(_smtpSettings.Server, _smtpSettings.Port, SecureSocketOptions.StartTls);

                    await client.AuthenticateAsync(_smtpSettings.Username, _smtpSettings.Password);
                    await client.SendAsync(message);
                    await client.DisconnectAsync(true);
                }
            }
            catch (Exception ex)
            {
                // Log the exception or handle it as needed
                _logger.LogError(ex, $"Error sending email to {email}");
            }

        }
    }
}
