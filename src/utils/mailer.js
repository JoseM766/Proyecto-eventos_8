import nodemailer from "nodemailer";

// El transporter se crea una sola vez y se reutiliza en cada envío.
const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: Number(process.env.MAIL_PORT),
  secure: Number(process.env.MAIL_PORT) === 465, // true para el puerto 465, false para 587/otros
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

export const sendTicketConfirmationEmail = async ({ to, eventTitle, quantity, reservationCode }) => {
  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject: `Inscripción confirmada: ${eventTitle}`,
    html: `
      <h2>¡Tu inscripción fue confirmada!</h2>
      <p><strong>Evento:</strong> ${eventTitle}</p>
      <p><strong>Cantidad de entradas:</strong> ${quantity}</p>
      <p><strong>Código de reserva:</strong> ${reservationCode}</p>
      <p>Guardá este código, te lo van a pedir en la entrada del evento.</p>
    `,
  });
};