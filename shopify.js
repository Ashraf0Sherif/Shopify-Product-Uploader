require("dotenv").config();

const axios = require("axios");
const fs = require("fs");
const FormData = require("form-data");

const {
    CREATE_PRODUCT,
    UPDATE_VARIANT,
    STAGED_UPLOAD,
    ATTACH_MEDIA,
    PUBLISH_PRODUCT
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
        throw new Error(JSON.stringify(response.data.errors, null, 2));
    }

    return response.data.data;
}

async function createProduct(product) {

    console.log(`Creating ${product.title}...`);

    const data = await graphQL(
        CREATE_PRODUCT,
        {
            product: {
                title: product.title,
                descriptionHtml: product.description,
                vendor: product.vendor,
                productType: product.productType,
                status: "ACTIVE"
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

    return data.productCreate.product;

}

async function updatePrice(
    productId,
    variantId,
    price
) {

    console.log("Updating Price...");

    const data = await graphQL(
        UPDATE_VARIANT,
        {
            productId,
            variants: [
                {
                    id: variantId,
                    price: price.toString()
                }
            ]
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

}

async function stageUpload(imagePath) {

    console.log("Creating staged upload...");

    const stat = fs.statSync(imagePath);

    const mutation = STAGED_UPLOAD;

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
        mutation,
        variables
    );

    return data.stagedUploadsCreate.stagedTargets[0];

}

async function attachImage(productId, imageUrl) {

    console.log("Attaching image...");

    const data = await graphQL(
        ATTACH_MEDIA,
        {
            productId,
            media: [
                {
                    originalSource: imageUrl,
                    mediaContentType: "IMAGE"
                }
            ]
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

module.exports = {

    graphQL,

    createProduct,

    updatePrice,

    stageUpload,

    attachImage,

    publishProduct

};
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

