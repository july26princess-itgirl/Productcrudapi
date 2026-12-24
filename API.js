const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const products = new Map();
let nextId = 1;

function validateProductPayload(payload, { partial = false } = {}) {
    const errors = [];

    if (!partial || Object.prototype.hasOwnProperty.call(payload, 'name')) {
        if (typeof payload.name !== 'string' || payload.name.trim() === '') {
            errors.push('name must be a non-empty string');
        }
    }

    if (!partial || Object.prototype.hasOwnProperty.call(payload, 'price')) {
        if (typeof payload.price !== 'number' || Number.isNaN(payload.price) || payload.price < 0) {
            errors.push('price must be a non-negative number');
        }
    }

    return errors;
}

app.post('/products', (req, res) => {
    const payload = req.body || {};
    const errors = validateProductPayload(payload);
    if (errors.length > 0) {
        return res.status(400).json({ errors });
    }

    const id = nextId++;
    const product = {
        id,
        name: payload.name.trim(),
        price: payload.price,
        description: (payload.description || '').trim(),
    };
    products.set(id, product);
    return res.status(201).json(product);
});

app.get('/products', (req, res) => {
    return res.status(200).json(Array.from(products.values()));
});

app.get('/products/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid product ID' });
    }

    const product = products.get(id);
    if (!product) {
        return res.status(404).json({ error: 'Product not found' });
    }
    return res.status(200).json(product);
});

function updateProduct(req, res, { partial }) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid product ID' });
    }

    const existing = products.get(id);
    if (!existing) {
        return res.status(404).json({ error: 'Product not found' });
    }

    const payload = req.body || {};
    const errors = validateProductPayload(payload, { partial });
    if (errors.length > 0) {
        return res.status(400).json({ errors });
    }

    const updated = {
        id,
        name: payload.name !== undefined ? payload.name.trim() : existing.name,
        price: payload.price !== undefined ? payload.price : existing.price,
        description: payload.description !== undefined ? payload.description.trim() : existing.description,
    };
    products.set(id, updated);
    return res.status(200).json(updated);
}

app.put('/products/:id', (req, res) => updateProduct(req, res, { partial: false }));
app.patch('/products/:id', (req, res) => updateProduct(req, res, { partial: true }));

app.delete('/products/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid product ID' });
    }
    if (!products.has(id)) {
        return res.status(404).json({ error: 'Product not found' });
    }

    products.delete(id);
    return res.status(204).send();
});

app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ error: 'Request body must be valid JSON' });
    }
    return next(err);
});

app.listen(PORT, () => {
    console.log(`Products API running on http://localhost:${PORT}`);
});