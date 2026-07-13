// Fetch and display all products on the dashboard
async function loadDashboard() {
    const grid = document.getElementById('productsGrid');
    const count = document.getElementById('totalProductsCount');
    if (!grid) return;

    try {
        const response = await fetch('/api/products');
        const products = await response.json();
        
        count.innerText = products.length;

        if (products.length === 0) {
            grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-muted);">لا توجد منتجات حالياً. ابدأ بإضافة منتج جديد.</p>';
            return;
        }

        grid.innerHTML = products.map((product, index) => {
            const defaultImage = product.images && product.images.length > 0 
                ? (product.images[0].startsWith('./images/') ? product.images[0].replace('./images/', '/images/') : product.images[0])
                : (product.image ? (product.image.startsWith('./images/') ? product.image.replace('./images/', '/images/') : product.image) : '/images/placeholder.jpg');

            return `
            <div class="product-card">
                <img src="${defaultImage}" alt="${product.title.ar}" class="product-image" onerror="this.src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9IiM1NSIvPjwvc3ZnPg=='">
                <div class="product-info">
                    <h3>${product.title.ar}</h3>
                    <p>${product.description.ar.substring(0, 50)}...</p>
                    <div class="product-meta">
                        <span class="badge">${product.variants.length} خيارات</span>
                        <div>
                            <button onclick="deleteProduct(${index})" class="btn" style="background:var(--danger); color:white; padding: 0.4rem 0.8rem; margin-left:0.5rem;">مسح 🗑️</button>
                            <a href="/product-details.html?id=${index}" class="btn btn-secondary" style="padding: 0.4rem 1rem;">التفاصيل</a>
                        </div>
                    </div>
                </div>
            </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading products:', error);
        grid.innerHTML = '<p style="color: var(--danger);">حدث خطأ أثناء تحميل المنتجات.</p>';
    }
}

// Upload all products
const uploadAllBtn = document.getElementById('uploadAllBtn');
if (uploadAllBtn) {
    uploadAllBtn.addEventListener('click', async () => {
        uploadAllBtn.innerText = 'جاري الرفع... ⏳';
        uploadAllBtn.disabled = true;

        try {
            const res = await fetch('/api/upload-all', { method: 'POST' });
            const data = await res.json();
            if (res.ok) {
                alert('تم رفع جميع المنتجات بنجاح 🎉');
            } else {
                alert('خطأ: ' + data.error);
            }
        } catch (e) {
            alert('حدث خطأ أثناء الرفع.');
        } finally {
            uploadAllBtn.innerText = 'رفع الكل لـ Shopify';
            uploadAllBtn.disabled = false;
        }
    });
}

// Handle Add Product Form
const addProductForm = document.getElementById('addProductForm');
if (addProductForm) {
    addProductForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const submitBtn = addProductForm.querySelector('button[type="submit"]');
        submitBtn.innerText = 'جاري الحفظ...';
        submitBtn.disabled = true;

        const variants = [];
        const variantRows = document.querySelectorAll('.variant-row');
        
        const colorsSet = new Set();
        const sizesSet = new Set();

        variantRows.forEach(row => {
            const color = row.querySelector('.var-color').value.trim() || 'Default';
            const size = row.querySelector('.var-size').value.trim() || 'Default';
            const price = parseFloat(row.querySelector('.var-price').value) || 0;
            
            colorsSet.add(color);
            sizesSet.add(size);
            
            variants.push({
                color: color,
                size: size,
                price: price,
                sku: `SKU-${Math.floor(Math.random()*10000)}`
            });
        });

        if (variants.length === 0) {
            alert('يجب إضافة خيار واحد على الأقل للمنتج.');
            submitBtn.innerText = 'حفظ المنتج';
            submitBtn.disabled = false;
            return;
        }

        const colorsArr = Array.from(colorsSet);
        const sizesArr = Array.from(sizesSet);

        const productData = {
            title: {
                en: document.getElementById('titleEn').value,
                ar: document.getElementById('titleAr').value
            },
            description: {
                en: document.getElementById('descEn').value,
                ar: document.getElementById('descAr').value
            },
            vendor: {
                en: document.getElementById('vendorEn').value,
                ar: document.getElementById('vendorAr').value
            },
            productType: {
                en: document.getElementById('typeEn').value,
                ar: document.getElementById('typeAr').value
            },
            colors: colorsArr,
            sizes: sizesArr,
            variants: variants
        };

        const formData = new FormData();
        formData.append('productData', JSON.stringify(productData));
        
        const imageFiles = document.getElementById('productImages').files;
        for (let i = 0; i < imageFiles.length; i++) {
            formData.append('images', imageFiles[i]);
        }

        try {
            const res = await fetch('/api/products', {
                method: 'POST',
                body: formData
            });
            if (res.ok) {
                window.location.href = '/index.html';
            } else {
                alert('فشل في حفظ المنتج');
                submitBtn.innerText = 'حفظ المنتج';
                submitBtn.disabled = false;
            }
        } catch (error) {
            console.error(error);
            alert('حدث خطأ');
            submitBtn.innerText = 'حفظ المنتج';
            submitBtn.disabled = false;
        }
    });
}

// Load specific product details
window.loadProductDetails = async function(index) {
    const container = document.getElementById('detailsContainer');
    const subtitle = document.getElementById('productSubtitle');
    
    try {
        const response = await fetch('/api/products');
        const products = await response.json();
        const product = products[index];

        if (!product) {
            container.innerHTML = '<p>المنتج غير موجود</p>';
            subtitle.innerText = '';
            return;
        }

        subtitle.innerText = product.title.ar;

        const imagesHtml = (product.images || [product.image || '']).map(img => {
            const src = img.startsWith('./images/') ? img.replace('./images/', '/images/') : img;
            return `<img src="${src}" alt="Image">`;
        }).join('');

        const variantsHtml = product.variants.map(v => `
            <tr>
                <td>${v.sku || '-'}</td>
                <td>${v.color}</td>
                <td>${v.size}</td>
                <td>$${v.price}</td>
            </tr>
        `).join('');

        container.innerHTML = `
            <div class="details-grid">
                <div class="glass-panel">
                    <h3>الصور</h3>
                    <div class="images-gallery" style="margin-top:1rem;">
                        ${imagesHtml || '<p>لا توجد صور</p>'}
                    </div>
                </div>
                
                <div class="glass-panel">
                    <h3>البيانات الأساسية</h3>
                    <p><strong>الاسم (إنجليزي):</strong> ${product.title.en}</p>
                    <p><strong>الوصف:</strong> ${product.description.ar || 'بدون وصف'}</p>
                    <p><strong>الماركة:</strong> ${product.vendor.ar}</p>
                    <p><strong>النوع:</strong> ${product.productType.ar}</p>
                    
                    <h3 style="margin-top: 2rem; margin-bottom: 1rem;">الخيارات المتاحة (Variants)</h3>
                    <div style="overflow-x:auto;">
                        <table class="variants-table">
                            <thead>
                                <tr>
                                    <th>SKU</th>
                                    <th>اللون</th>
                                    <th>المقاس</th>
                                    <th>السعر</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${variantsHtml}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        // Single Upload Button
        const uploadSingleBtn = document.getElementById('uploadSingleBtn');
        uploadSingleBtn.addEventListener('click', async () => {
            uploadSingleBtn.innerText = 'جاري الرفع... ⏳';
            uploadSingleBtn.disabled = true;

            try {
                const res = await fetch(`/api/upload/${index}`, { method: 'POST' });
                const data = await res.json();
                if (res.ok) {
                    alert(data.message || 'تم الرفع بنجاح 🎉');
                } else {
                    alert('خطأ: ' + (data.details || data.error));
                }
            } catch (e) {
                alert('حدث خطأ أثناء الرفع.');
            } finally {
                uploadSingleBtn.innerText = 'رفع لـ Shopify 🚀';
                uploadSingleBtn.disabled = false;
            }
        });

    } catch (error) {
        console.error(error);
        container.innerHTML = '<p>حدث خطأ أثناء تحميل التفاصيل.</p>';
    }
};

// Load Shopify Products
window.loadShopifyProducts = async function() {
    const grid = document.getElementById('shopifyGrid');
    if (!grid) return;

    try {
        const response = await fetch('/api/shopify-products');
        const products = await response.json();

        if (products.length === 0) {
            grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-muted);">لا توجد منتجات على متجر Shopify حالياً.</p>';
            return;
        }

        grid.innerHTML = products.map((product) => {
            const defaultImage = product.images && product.images.nodes.length > 0 
                ? product.images.nodes[0].url
                : '/images/placeholder.jpg';

            return `
            <div class="product-card">
                <img src="${defaultImage}" alt="${product.title}" class="product-image" onerror="this.src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9IiM1NSIvPjwvc3ZnPg=='">
                <div class="product-info">
                    <h3>${product.title}</h3>
                    <div class="product-meta" style="margin-top:1rem;">
                        <span class="badge">${product.variants.nodes.length} خيارات</span>
                        <div>
                            <button onclick="deleteShopifyProductLive('${product.id}')" class="btn" style="background:var(--danger); color:white; padding: 0.4rem 0.8rem; margin-left:0.5rem;">مسح 🗑️</button>
                            <a href="/shopify-product-details.html?handle=${product.handle}" class="btn btn-secondary" style="padding: 0.4rem 1rem;">التفاصيل</a>
                        </div>
                    </div>
                </div>
            </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading Shopify products:', error);
        grid.innerHTML = '<p style="color: var(--danger);">حدث خطأ أثناء تحميل منتجات متجر Shopify.</p>';
    }
};

// Delete Local Product
window.deleteProduct = async function(index) {
    if(!confirm('هل أنت متأكد من مسح هذا المنتج من القائمة المحلية؟')) return;
    
    try {
        const res = await fetch(`/api/products/${index}`, { method: 'DELETE' });
        if(res.ok) {
            loadDashboard();
        } else {
            alert('حدث خطأ أثناء المسح');
        }
    } catch(e) {
        console.error(e);
        alert('حدث خطأ أثناء المسح');
    }
}

// Delete Shopify Live Product
window.deleteShopifyProductLive = async function(id) {
    if(!confirm('هل أنت متأكد من مسح هذا المنتج بشكل نهائي من متجر Shopify؟')) return;
    
    try {
        const res = await fetch(`/api/shopify-products/delete`, { 
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ id })
        });
        
        const data = await res.json();
        
        if(res.ok) {
            alert('تم مسح المنتج بنجاح من Shopify ✅');
            if (window.loadShopifyProducts) window.loadShopifyProducts();
        } else {
            alert('خطأ: ' + (data.details || data.error));
        }
    } catch(e) {
        console.error(e);
        alert('حدث خطأ أثناء الاتصال بالخادم');
    }
}

// Variant Rows Logic
window.addVariantRow = function() {
    const container = document.getElementById('variantsContainer');
    if (!container) return;
    
    const row = document.createElement('div');
    row.className = 'form-row variant-row';
    row.style.marginBottom = '1rem';
    row.innerHTML = `
        <div class="form-group" style="margin-bottom:0;">
            <input type="text" class="var-color" placeholder="اللون (مثال: أسود)" required>
        </div>
        <div class="form-group" style="margin-bottom:0;">
            <input type="text" class="var-size" placeholder="المقاس (مثال: 41)" required>
        </div>
        <div class="form-group" style="margin-bottom:0;">
            <input type="number" step="0.01" class="var-price" placeholder="السعر" required>
        </div>
        <button type="button" class="btn" style="background:var(--danger); color:white; padding:0.5rem;" onclick="this.parentElement.remove()">X</button>
    `;
    container.appendChild(row);
}

// Initialize Dashboard if on index
if (window.location.pathname === '/' || window.location.pathname === '/index.html') {
    loadDashboard();
}

// Initialize variant row if on add product
if (window.location.pathname === '/add-product.html') {
    addVariantRow();
}

// Load Shopify Product Details
window.loadShopifyProductDetails = async function(handle) {
    const container = document.getElementById('detailsContainer');
    const subtitle = document.getElementById('productSubtitle');
    
    try {
        const response = await fetch(`/api/shopify-products/${handle}`);
        const product = await response.json();

        if (response.status === 404 || !product) {
            container.innerHTML = '<p>المنتج غير موجود على المتجر.</p>';
            subtitle.innerText = '';
            return;
        }

        subtitle.innerText = product.title;

        const imagesHtml = product.images.edges.length > 0 
            ? product.images.edges.map(img => `<img src="${img.node.url}" alt="${img.node.altText || product.title}">`).join('')
            : '<p>لا توجد صور</p>';

        const variantsHtml = product.variants.edges.map(v => `
            <tr>
                <td>${v.node.title}</td>
                <td>${v.node.priceV2.amount} ${v.node.priceV2.currencyCode}</td>
                <td>${v.node.availableForSale ? 'متوفر ✅' : 'غير متوفر ❌'}</td>
                <td>${v.node.quantityAvailable || '-'}</td>
            </tr>
        `).join('');

        const collectionsHtml = product.collections.edges.length > 0
            ? product.collections.edges.map(c => `<span class="badge" style="margin-left:5px;">${c.node.title}</span>`).join('')
            : 'لا توجد مجموعات';

        container.innerHTML = `
            <div class="details-grid">
                <div class="glass-panel">
                    <h3>الصور</h3>
                    <div class="images-gallery" style="margin-top:1rem;">
                        ${imagesHtml}
                    </div>
                </div>
                
                <div class="glass-panel">
                    <h3>البيانات الأساسية (Shopify Storefront)</h3>
                    <p><strong>الاسم:</strong> ${product.title}</p>
                    <p><strong>Handle:</strong> ${product.handle}</p>
                    <p><strong>الوصف:</strong> ${product.description || 'بدون وصف'}</p>
                    <p><strong>الماركة:</strong> ${product.vendor}</p>
                    <p><strong>النوع:</strong> ${product.productType}</p>
                    <p><strong>نطاق السعر:</strong> ${product.priceRange.minVariantPrice.amount} - ${product.priceRange.maxVariantPrice.amount} ${product.priceRange.maxVariantPrice.currencyCode}</p>
                    <p><strong>المجموعات (Collections):</strong> <br> ${collectionsHtml}</p>
                    
                    <h3 style="margin-top: 2rem; margin-bottom: 1rem;">الخيارات المتاحة (Variants)</h3>
                    <div style="overflow-x:auto;">
                        <table class="variants-table">
                            <thead>
                                <tr>
                                    <th>الخيار</th>
                                    <th>السعر</th>
                                    <th>حالة التوفر</th>
                                    <th>الكمية المتاحة</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${variantsHtml}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

    } catch (error) {
        console.error(error);
        container.innerHTML = '<p>حدث خطأ أثناء تحميل تفاصيل المنتج من Shopify.</p>';
    }
};
// Initialize shopify product details if on shopify-product-details.html
if (window.location.pathname === '/shopify-product-details.html') {
    const urlParams = new URLSearchParams(window.location.search);
    const handle = urlParams.get('handle');
    if (handle) {
        loadShopifyProductDetails(handle);
    } else {
        document.getElementById('detailsContainer').innerHTML = '<p>Handle غير متوفر في الرابط</p>';
    }
}
