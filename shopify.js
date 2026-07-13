require("dotenv").config();

const axios = require("axios");
const fs = require("fs");

const {
    CREATE_PRODUCT,
    CREATE_VARIANTS,
    GET_VARIANTS,
    UPDATE_VARIANTS,
    GET_TRANSLATABLE_RESOURCE,
    REGISTER_TRANSLATIONS,
    GET_LOCATIONS,
    SET_INVENTORY,
    ACTIVATE_INVENTORY,
    ENABLE_INVENTORY_TRACKING,
    STAGED_UPLOAD,
    ATTACH_MEDIA,
    PUBLISH_PRODUCT,
    GET_SHOPIFY_PRODUCTS
} = require("./graphql");

const BASE_URL =
    `https://${process.env.STORE_URL}/admin/api/${process.env.API_VERSION}/graphql.json`;

const headers = {
    "Content-Type": "application/json",
    "X-Shopify-Access-Token": process.env.ADMIN_TOKEN
};
async function graphQL(query, variables = {}) {

    const response = await axios.post(
        BASE_URL,
        {
            query,
            variables
        },
        {
            headers
        }
    );


    if (response.data.errors) {

        console.log(
            JSON.stringify(
                response.data.errors,
                null,
                2
            )
        );

        throw new Error(
            JSON.stringify(response.data.errors)
        );

    }


    return response.data.data;
}

async function getShopifyProducts() {
    console.log("Getting Shopify products via Storefront API...");
    const url = `https://${process.env.STORE_URL}/api/2024-01/graphql.json`;
    
    const query = `
    query {
      products(first: 50, sortKey: CREATED_AT, reverse: true) {
        edges {
          node {
            id
            handle
            title
            images(first: 1) {
              edges {
                node {
                  url
                }
              }
            }
            variants(first: 10) {
              edges {
                node {
                  price {
                    amount
                  }
                  title
                  sku
                }
              }
            }
          }
        }
      }
    }
    `;

    const response = await axios.post(url, { query }, {
        headers: {
            "Content-Type": "application/json",
            "X-Shopify-Storefront-Access-Token": process.env.STOREFRONT_TOKEN
        }
    });

    if (response.data.errors) {
        throw new Error(JSON.stringify(response.data.errors));
    }

    const products = response.data.data.products.edges.map(edge => edge.node);

    // Map Storefront GraphQL response to expected format for the frontend
    return products.map(p => ({
        id: p.id,
        handle: p.handle,
        title: p.title,
        images: {
            nodes: p.images.edges.map(img => ({ url: img.node.url }))
        },
        variants: {
            nodes: p.variants.edges.map(v => ({ price: v.node.price.amount, title: v.node.title, sku: v.node.sku }))
        }
    }));
}

async function getShopifyProductByHandle(handle) {
    console.log(`Getting Shopify product details for handle: ${handle}...`);
    const url = `https://${process.env.STORE_URL}/api/2024-01/graphql.json`;
    
    const query = `
    query GetProductByHandle($handle: String!) {
      productByHandle(handle: $handle) {
        id
        title
        handle
        description
        descriptionHtml
        vendor
        productType
        collections(first: 5) {
          edges {
            node {
              id
              title
              handle
            }
          }
        }
        priceRange {
          minVariantPrice {
            amount
            currencyCode
          }
          maxVariantPrice {
            amount
            currencyCode
          }
        }
        images(first: 10) {
          edges {
            node {
              id
              url
              altText
              width
              height
            }
          }
        }
        variants(first: 20) {
          edges {
            node {
              id
              title
              availableForSale
              selectedOptions {
                name
                value
              }
              priceV2 {
                amount
                currencyCode
              }
              quantityAvailable
            }
          }
        }
      }
    }
    `;

    const response = await axios.post(url, { query, variables: { handle } }, {
        headers: {
            "Content-Type": "application/json",
            "X-Shopify-Storefront-Access-Token": process.env.STOREFRONT_TOKEN
        }
    });

    if (response.data.errors) {
        throw new Error(JSON.stringify(response.data.errors));
    }

    return response.data.data.productByHandle;
}

async function deleteShopifyProduct(id) {
    console.log(`Deleting Shopify product with ID: ${id}...`);
    
    const query = `
    mutation ProductDelete($id: ID!) {
      productDelete(input: { id: $id }) {
        deletedProductId
        userErrors {
          field
          message
        }
      }
    }
    `;

    const data = await graphQL(query, { id });

    if (data.productDelete.userErrors.length > 0) {
        throw new Error(JSON.stringify(data.productDelete.userErrors, null, 2));
    }

    console.log(`Product ${data.productDelete.deletedProductId} deleted successfully ✅`);
    return data.productDelete;
}

async function createProduct(product) {

    console.log(`Creating ${product.title}...`);

    const productOptions = [];

    if (product.colors?.length) {

        productOptions.push({
            name: "Color",
            values: product.colors.map(color => ({
                name: color
            }))
        });

    }

    if (product.sizes?.length) {

        productOptions.push({
            name: "Size",
            values: product.sizes.map(size => ({
                name: size
            }))
        });

    }

    const data = await graphQL(
        CREATE_PRODUCT,
        {
            product: {
                title: product.title.en,
                descriptionHtml: product.description.en,
                vendor: product.vendor.en,
                productType: product.productType.en,
                status: "ACTIVE",
                productOptions
            }
        }
    );

    if (data.productCreate.userErrors.length) {

        throw new Error(
            JSON.stringify(
                data.productCreate.userErrors,
                null,
                2
            )
        );

    }

    const locationId = await getLocationId();

    console.log(locationId);



    return data.productCreate.product;

}

/**
 * Build variants automatically
 */
function buildVariants(product) {

    return product.variants.map(v => ({

        price: v.price.toString(),

        optionValues: [
            {
                optionName: "Color",
                name: v.color
            },
            {
                optionName: "Size",
                name: v.size
            }
        ]

    }));

}

async function createVariants(productId, product) {



    const variants = buildVariants(product);
    variants.shift();
    console.log("===== CREATE_VARIANTS =====");
    console.log(CREATE_VARIANTS);

    console.log("===== VARIABLES =====");
    console.log(JSON.stringify({
        productId,
        variants
    }, null, 2));
    const data = await graphQL(
        CREATE_VARIANTS,
        {
            productId,
            variants
        }
    );

    if (data.productVariantsBulkCreate.userErrors.length) {

        throw new Error(
            JSON.stringify(
                data.productVariantsBulkCreate.userErrors,
                null,
                2
            )
        );

    }

    console.log(
        `${data.productVariantsBulkCreate.productVariants.length} variants created ✅`
    );

}

async function deleteDefaultVariant(
    productId,
    variantId
) {

    console.log("Deleting default variant...");

    const data = await graphQL(
        DELETE_VARIANTS,
        {
            productId,
            variantsIds: [
                variantId
            ]
        }
    );

    if (data.productVariantsBulkDelete.userErrors.length) {

        throw new Error(
            JSON.stringify(
                data.productVariantsBulkDelete.userErrors,
                null,
                2
            )
        );

    }

    console.log("Default Variant Deleted ✅");

}
async function updateVariants(productId, product) {

    console.log("Updating variants...");

    const variantsResponse = await graphQL(
        GET_VARIANTS,
        {
            id: productId
        }
    );

    const shopifyVariants =
        variantsResponse.product.variants.nodes;

    const variantsToUpdate = [];

    for (const shopifyVariant of shopifyVariants) {

        const [color, size] =
            shopifyVariant.title.split(" / ");

        const localVariant =
            product.variants.find(v =>
                v.color === color &&
                v.size === size
            );

        if (!localVariant)
            continue;

        variantsToUpdate.push({
            id: shopifyVariant.id,
            price: localVariant.price.toString()
        });

    }

    console.log("===== QUERY =====");
    console.log(UPDATE_VARIANTS);

    console.log("===== VARIABLES =====");
    console.log(JSON.stringify({
        productId,
        variants: variantsToUpdate
    }, null, 2));

    const data = await graphQL(
        UPDATE_VARIANTS,
        {
            productId,
            variants: variantsToUpdate
        }
    );

    if (data.productVariantsBulkUpdate.userErrors.length) {
        throw new Error(
            JSON.stringify(
                data.productVariantsBulkUpdate.userErrors,
                null,
                2
            )
        );
    }

    console.log("Variants Updated ✅");
}

async function stageUpload(imagePath) {

    console.log("Creating staged upload...");

    const stat = fs.statSync(imagePath);

    const variables = {

        input: [

            {

                filename: imagePath.split("/").pop(),

                mimeType: "image/jpeg",

                httpMethod: "POST",

                fileSize: stat.size.toString(),

                resource: "IMAGE"

            }

        ]

    };

    const data = await graphQL(
        STAGED_UPLOAD,
        variables
    );

    return data.stagedUploadsCreate.stagedTargets[0];

}

async function attachImage(productId, imageUrls) {

    console.log("Attaching images...");

    const urls = Array.isArray(imageUrls) ? imageUrls : [imageUrls];
    const media = urls.map(url => ({
        originalSource: url,
        mediaContentType: "IMAGE"
    }));

    const data = await graphQL(
        ATTACH_MEDIA,
        {
            productId,
            media
        }
    );

    if (data.productCreateMedia.mediaUserErrors.length) {

        throw new Error(
            JSON.stringify(
                data.productCreateMedia.mediaUserErrors,
                null,
                2
            )
        );

    }

    console.log("Image attached successfully ✅");

}
async function getLocationId() {

    console.log("Getting Locations...");

    const data = await graphQL(GET_LOCATIONS);

    console.log(data.locations.nodes);

    const location = data.locations.nodes.find(
        l => l.name === "Shop location"
    );

    if (!location) {
        throw new Error("Shop location not found");
    }

    return location.id;
}
async function getVariants(productId) {

    const data = await graphQL(
        GET_VARIANTS,
        {
            id: productId
        }
    );

    console.log(data.product.variants.nodes);

    return data.product.variants.nodes;

}
async function setInventory(productId, quantity = 5) {

    console.log("Setting inventory...");

    const variants = await getVariants(productId);

    const locationId = await getLocationId();


    // Enable inventory tracking first
    for (const variant of variants) {
        await enableInventoryTracking(
            variant.inventoryItem.id
        );
    }

    // Activate inventory
    for (const variant of variants) {
        await activateInventory(
            variant.inventoryItem.id,
            locationId
        );
    }


    const quantities = variants.map(variant => ({
        inventoryItemId: variant.inventoryItem.id,
        locationId,
        quantity
    }));


    const data = await graphQL(
        SET_INVENTORY,
        {
            input: {
                reason: "correction",
                name: "available",
                ignoreCompareQuantity: true,
                quantities
            }
        }
    );


    if (data.inventorySetQuantities.userErrors.length) {

        throw new Error(
            JSON.stringify(
                data.inventorySetQuantities.userErrors,
                null,
                2
            )
        );

    }


    console.log("Inventory Updated ✅");

}

async function activateInventory(
    inventoryItemId,
    locationId
) {

    const data = await graphQL(
        ACTIVATE_INVENTORY,
        {
            inventoryItemId,
            locationId
        }
    );


    if (data.inventoryActivate.userErrors.length) {

        throw new Error(
            JSON.stringify(
                data.inventoryActivate.userErrors,
                null,
                2
            )
        );

    }

}

async function registerTranslations(
    productId,
    product
) {

    console.log("Registering Arabic translation...");

    // 1- Get digests
    const response = await graphQL(
        GET_TRANSLATABLE_RESOURCE,
        {
            resourceId: productId
        }
    );

    const content =
        response.translatableResource.translatableContent;

    const titleDigest =
        content.find(c => c.key === "title")?.digest;

    const bodyDigest =
        content.find(c => c.key === "body_html")?.digest;

    const vendorDigest =
        content.find(c => c.key === "vendor")?.digest;

    const productTypeDigest =
        content.find(c => c.key === "product_type")?.digest;

    const translations = [];

    if (titleDigest && product.title?.ar?.trim()) {
        translations.push({
            locale: "ar",
            key: "title",
            value: product.title.ar,
            translatableContentDigest: titleDigest
        });
    }

    if (bodyDigest && product.description?.ar?.trim()) {
    translations.push({
        locale: "ar",
        key: "body_html",
        value: product.description.ar.trim(),
        translatableContentDigest: bodyDigest
    });
}

    if (vendorDigest && product.vendor?.ar?.trim()) {
        translations.push({
            locale: "ar",
            key: "vendor",
            value: product.vendor.ar,
            translatableContentDigest: vendorDigest
        });
    }

    if (productTypeDigest && product.productType?.ar?.trim()) {
        translations.push({
            locale: "ar",
            key: "product_type",
            value: product.productType.ar,
            translatableContentDigest: productTypeDigest
        });
    }



    if (!translations.length) {

        console.log("No translations found.");

        return;

    }

    const data = await graphQL(
        REGISTER_TRANSLATIONS,
        {
            resourceId: productId,
            translations
        }
    );

    if (data.translationsRegister.userErrors.length) {

        throw new Error(
            JSON.stringify(
                data.translationsRegister.userErrors,
                null,
                2
            )
        );

    }

    console.log("Arabic translation added ✅");

}

async function enableInventoryTracking(inventoryItemId) {
    const data = await graphQL(
        ENABLE_INVENTORY_TRACKING,
        {
            id: inventoryItemId,
            input: {
                tracked: true
            }
        }
    );

    if (data.inventoryItemUpdate.userErrors.length) {
        throw new Error(
            JSON.stringify(
                data.inventoryItemUpdate.userErrors,
                null,
                2
            )
        );
    }
}

async function publishProduct(productId) {

    console.log("Publishing...");

    const data = await graphQL(
        PUBLISH_PRODUCT,
        {
            id: productId,
            input: [
                {
                    publicationId: process.env.PUBLICATION_ID
                }
            ]
        }
    );

    if (data.publishablePublish.userErrors.length) {

        throw new Error(
            JSON.stringify(
                data.publishablePublish.userErrors,
                null,
                2
            )
        );

    }

    console.log("Published ✅");

}

module.exports = {

    graphQL,

    createProduct,

    createVariants,

    updateVariants,

    registerTranslations,

    setInventory,

    stageUpload,

    attachImage,

    publishProduct,

    getShopifyProducts,
    getShopifyProductByHandle,
    deleteShopifyProduct

};