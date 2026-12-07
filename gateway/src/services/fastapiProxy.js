const axios = require('axios');
const FormData = require('form-data');
const config = require('../config');

async function forwardToFastAPI(req, res, targetPath) {
  try {
    const url = `${config.fastapiBaseUrl}/internal${targetPath}`;
    
    // Build secure forwarded headers
    const headers = {
      'x-internal-secret': config.internalServiceSecret,
      'x-correlation-id': req.correlationId || '',
    };

    // Forward Bearer token from client if provided
    if (req.headers.authorization) {
      headers['authorization'] = req.headers.authorization;
    }

    let requestData = req.body;
    
    // Check if multipart upload from multer
    if (req.file) {
      const form = new FormData();
      form.append('file', req.file.buffer, {
        filename: req.file.originalname,
        contentType: req.file.mimetype,
      });
      // Append form fields
      if (req.body) {
        Object.keys(req.body).forEach((key) => {
          form.append(key, req.body[key]);
        });
      }
      requestData = form;
      Object.assign(headers, form.getHeaders());
    }

    const response = await axios({
      method: req.method,
      url,
      headers,
      params: req.query,
      data: requestData,
      timeout: 30000,
      validateStatus: () => true, // Don't throw on HTTP error codes, let gateway normalize
    });

    // Check if response is error from FastAPI
    if (response.status >= 400) {
      const errDetail = response.data?.detail || response.data?.message || 'Upstream request failed';
      return res.status(response.status).json({
        error: {
          code: response.data?.code || (response.status === 403 ? 'FORBIDDEN' : response.status === 401 ? 'UNAUTHORIZED' : 'REQUEST_FAILED'),
          message: typeof errDetail === 'string' ? errDetail : JSON.stringify(errDetail),
          request_id: req.correlationId,
        },
      });
    }

    // Forward successful response
    return res.status(response.status).json(response.data);
  } catch (err) {
    if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
      return res.status(503).json({
        error: {
          code: 'BACKEND_SERVICE_UNAVAILABLE',
          message: 'The agricultural core backend service is temporarily unavailable. Please verify FastAPI is running.',
          request_id: req.correlationId,
        },
      });
    }

    return res.status(500).json({
      error: {
        code: 'GATEWAY_PROXY_ERROR',
        message: err.message || 'Error communicating with agricultural processing engine',
        request_id: req.correlationId,
      },
    });
  }
}

module.exports = { forwardToFastAPI };

