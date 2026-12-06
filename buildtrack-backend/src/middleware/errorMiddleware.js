// XỬ LÝ LỖI CHUNG
const errorMiddleware = (res, statusCode = 500, message = "Lỗi máy chủ") => {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify({
        success: false,
        message: message
    }));
};

module.exports = errorMiddleware;