const errorHandler = (err, req, res, next) => {
    console.error('Error:', {
        message: err.message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
        path: req.path,
        method: req.method,
        user: req.session?.user?.id
    });

    const status = err.status || 500;
    const message = process.env.NODE_ENV === 'production' && status === 500
        ? 'Internal server error'
        : err.message;

    if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.status(status).json({
            success: false,
            message,
            status
        });
    }

    res.status(status).render('pages/error', {
        title: 'Error',
        message,
        code: status,
        backUrl: '/home',
        user: req.session.user || null
    });
};

const notFoundHandler = (req, res) => {
    res.status(404).render('pages/error', {
        title: 'Page Not Found',
        message: 'Page not found',
        code: 404,
        backUrl: '/home',
        user: req.session.user || null
    });
};

module.exports = {
    errorHandler,
    notFoundHandler
};