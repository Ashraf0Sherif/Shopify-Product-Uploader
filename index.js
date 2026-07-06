require("dotenv").config();

const fs = require("fs");

const {
    createProduct,
    updatePrice,
    stageUpload,
    attachImage,
    publishProduct
} = require("./shopify");

const {
    uploadImage
} = require("./uploader");

async function uploadProduct(product) {

    try {

        console.log("\n====================================");
        console.log(`Uploading ${product.title}`);
        console.log("====================================");

        // 1- Create Product
        const createdProduct = await createProduct(product);

        const productId = createdProduct.id;
        const variantId = createdProduct.variants.nodes[0].id;

        console.log("Product Created ✅");

        // 2- Update Price
        await updatePrice(
            productId,
            variantId,
            product.price
        );

        console.log("Price Updated ✅");

        // 3- Stage Upload
        const stagedTarget = await stageUpload(
            product.image
        );

        // 4- Upload Image
        const imageUrl = await uploadImage(
            stagedTarget,
            product.image
        );

        // 5- Attach Image
        await attachImage(
            productId,
            imageUrl
        );

        console.log("Image Attached ✅");

        // 6- Publish
        await publishProduct(
            productId
        );

        console.log("Published ✅");

        console.log(`${product.title} Finished 🎉`);

    } catch (e) {

        console.error(e.message);

    }

}

async function main() {

    const products = JSON.parse(
        fs.readFileSync(
            "./products.json",
            "utf8"
        )
    );

    for (const product of products) {

        await uploadProduct(product);

    }

    console.log("\nDone ❤️");

}

main();