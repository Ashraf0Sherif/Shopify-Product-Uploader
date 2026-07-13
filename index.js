require("dotenv").config();

const fs = require("fs");

const {
    createProduct,
    createVariants,
    updateVariants,
    registerTranslations,
    setInventory,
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

        console.log(createdProduct.variants.nodes);

        const productId = createdProduct.id;
        const variantId = createdProduct.variants.nodes[0].id;

        await createVariants(
            productId,
            product
        );
        await updateVariants(
            productId,
            product
        );
        await setInventory(
            productId,
            5
        );

        await registerTranslations(
            productId,
            product
        );

        // 3- Stage and Upload Images
        const imageUrls = [];
        const imagesToUpload = product.images || (product.image ? [product.image] : []);

        for (const imgPath of imagesToUpload) {
            const stagedTarget = await stageUpload(imgPath);
            const imageUrl = await uploadImage(stagedTarget, imgPath);
            imageUrls.push(imageUrl);
        }

        // 5- Attach Images
        if (imageUrls.length > 0) {
            await attachImage(
                productId,
                imageUrls
            );
        }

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