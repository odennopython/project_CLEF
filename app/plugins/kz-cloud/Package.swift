// swift-tools-version: 5.9
import PackageDescription

// 風切の保存の引き継ぎ（docs/176）。npx cap sync が CapApp-SPM の Package.swift に足す（package.json の dependencies に "kz-cloud": "file:plugins/kz-cloud"）
let package = Package(
    name: "KzCloud",
    platforms: [.iOS(.v15)],
    products: [
        .library(name: "KzCloud", targets: ["KzCloudPlugin"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", from: "8.0.0")
    ],
    targets: [
        .target(
            name: "KzCloudPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "Cordova", package: "capacitor-swift-pm")
            ],
            path: "ios/Sources/KzCloudPlugin")
    ]
)
