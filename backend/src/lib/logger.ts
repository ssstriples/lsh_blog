import winston from "winston";

const { combine, timestamp, printf, colorize, errors } = winston.format;

const logFormat = printf(({ level, message, timestamp: ts, stack }) => {
  return `${ts} [${level}]: ${stack || message}`;
});

// 운영(Railway 등 컨테이너)에서는 로그를 파일이 아닌 stdout으로만 내보낸다:
// 컨테이너 디스크는 재배포 때마다 사라지고 파일이 무한정 커질 수 있으며, 호스팅 서비스가 stdout을 수집해 보여준다.
const isProduction = process.env.NODE_ENV === "production";

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: combine(errors({ stack: true }), timestamp(), logFormat),
  transports: [
    new winston.transports.Console({
      // 색상 코드는 터미널에서만 의미가 있다 — 운영 로그 뷰어에서는 깨진 문자로 보인다
      format: isProduction
        ? combine(timestamp(), logFormat)
        : combine(colorize(), timestamp(), logFormat),
    }),
    ...(isProduction
      ? []
      : [
          new winston.transports.File({ filename: "logs/error.log", level: "error" }),
          new winston.transports.File({ filename: "logs/combined.log" }),
        ]),
  ],
});
