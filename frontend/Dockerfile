# Build stage
FROM node:18-alpine as builder

ARG APP_FILE
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Create React app structure
RUN mkdir -p public src

# Copy the trading dashboard file
COPY ${APP_FILE} ./src/App.jsx

# Create minimal public/index.html
RUN echo '<!DOCTYPE html>\n\
<html lang="en">\n\
<head>\n\
  <meta charset="utf-8" />\n\
  <meta name="viewport" content="width=device-width, initial-scale=1" />\n\
  <meta name="theme-color" content="#000000" />\n\
  <title>AI Trading Platform</title>\n\
</head>\n\
<body>\n\
  <noscript>You need to enable JavaScript to run this app.</noscript>\n\
  <div id="root"></div>\n\
</body>\n\
</html>' > public/index.html

# Create index.js
RUN echo "import React from 'react';\n\
import ReactDOM from 'react-dom/client';\n\
import App from './App';\n\
\n\
const root = ReactDOM.createRoot(document.getElementById('root'));\n\
root.render(\n\
  <React.StrictMode>\n\
    <App />\n\
  </React.StrictMode>\n\
);" > src/index.js

# Build the application
RUN npm run build

# Production stage
FROM nginx:alpine
COPY --from=builder /app/build /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
