const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { uploadProduct } = require('./index');
const { getShopifyProducts, getShopifyProductByHandle, deleteShopifyProduct } = require('./shopify');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
// Also serve images so we can see them in the UI
app.use('/images', express.static(path.join(__dirname, 'images')));

// Multer storage configuration
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, './images')
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        cb(null, uniqueSuffix + '-' + file.originalname)
    }
});
const upload = multer({ storage: storage });

// Helper to read products
const getProducts = () => {
    try {
        const data = fs.readFileSync('./products.json', 'utf8');
        return JSON.parse(data);
    } catch (e) {
        return [];
    }
};

// API Routes
app.get('/api/products', (req, res) => {
    const products = getProducts();
    res.json(products);
});

app.post('/api/products', upload.array('images'), (req, res) => {
    try {
        const products = getProducts();
        const newProduct = JSON.parse(req.body.productData);
        
        // Map uploaded files to their paths
        if (req.files && req.files.length > 0) {
            newProduct.images = req.files.map(file => `./images/${file.filename}`);
        }

        products.push(newProduct);
        fs.writeFileSync('./products.json', JSON.stringify(products, null, 2));

        res.status(201).json({ message: 'Product added successfully', product: newProduct });
    } catch (error) {
        console.error("Error saving product:", error);
        res.status(500).json({ error: 'Failed to add product' });
    }
});

app.delete('/api/products/:index', (req, res) => {
    try {
        const index = parseInt(req.params.index);
        let products = getProducts();
        
        if (index >= 0 && index < products.length) {
            products.splice(index, 1);
            fs.writeFileSync('./products.json', JSON.stringify(products, null, 2));
            res.json({ message: 'Product deleted successfully' });
        } else {
            res.status(404).json({ error: 'Product not found' });
        }
    } catch (error) {
        console.error("Error deleting product:", error);
        res.status(500).json({ error: 'Failed to delete product' });
    }
});

app.get('/api/shopify-products', async (req, res) => {
    try {
        const shopifyProducts = await getShopifyProducts();
        res.json(shopifyProducts);
    } catch (error) {
        console.error("Error fetching Shopify products:", error);
        res.status(500).json({ error: 'Failed to fetch Shopify products', details: error.message });
    }
});


app.get('/api/shopify-products/:handle', async (req, res) => {
    try {
        const product = await getShopifyProductByHandle(req.params.handle);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json(product);
    } catch (error) {
        console.error("Error fetching Shopify product details:", error);
        res.status(500).json({ error: 'Failed to fetch product details', details: error.message });
    }
});

app.post('/api/shopify-products/delete', async (req, res) => {
    try {
        const { id } = req.body;
        if (!id) {
            return res.status(400).json({ error: 'Product ID is required' });
        }
        await deleteShopifyProduct(id);
        res.json({ message: 'Product deleted successfully from Shopify.' });
    } catch (error) {
        console.error("Error deleting Shopify product:", error);
        res.status(500).json({ error: 'Failed to delete product from Shopify', details: error.message });
    }
});

app.post('/api/upload/:index', async (req, res) => {
    try {
        const index = parseInt(req.params.index);
        const products = getProducts();
        
        if (index < 0 || index >= products.length) {
            return res.status(404).json({ error: 'Product not found' });
        }

        const product = products[index];
        await uploadProduct(product);
        
        res.json({ message: `Successfully uploaded ${product.title.en} to Shopify.` });
    } catch (error) {
        console.error("Upload error:", error);
        res.status(500).json({ error: 'Failed to upload product to Shopify', details: error.message });
    }
});

app.post('/api/upload-all', async (req, res) => {
    try {
        const products = getProducts();
        
        for (const product of products) {
            await uploadProduct(product);
        }
        
        res.json({ message: 'Successfully uploaded all products to Shopify.' });
    } catch (error) {
        console.error("Upload all error:", error);
        res.status(500).json({ error: 'Failed to upload all products to Shopify', details: error.message });
    }
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
