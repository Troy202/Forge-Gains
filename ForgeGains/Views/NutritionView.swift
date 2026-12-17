import SwiftUI

struct NutritionView: View {
    @EnvironmentObject var auth: AuthStore
    @State var date = Date()
    @State var logs: [FoodLog] = []
    @State var adding = false

    private func total(_ key: KeyPath<FoodLog, Double>) -> Int { Int(logs.reduce(0) { $0 + $1[keyPath: key] }) }

    var body: some View {
        NavigationStack {
            IronList {
                DatePicker("Day", selection: $date, displayedComponents: .date)
                if let p = auth.profile {
                    let t = PlanGenerator.targets(for: p)
                    Section("Today") {
                        meter("Calories", total(\.calories), t?.calories)
                        meter("Protein (g)", total(\.protein_g), t?.protein)
                        meter("Carbs (g)", total(\.carbs_g), t?.carbs)
                        meter("Fat (g)", total(\.fat_g), t?.fat)
                        meter("Water (oz)", Int(Double(total(\.water_ml)) / Units.mlPerOz), t?.waterOz)
                        AsyncButton(title: "+ 8 oz water") {
                            try await Backend.insert("food_logs", [FoodLog(day: Day.key(date), meal: "drink",
                                                                           name: "Water", water_ml: 8 * Units.mlPerOz)])
                            await load()
                        }
                    }
                }
                ForEach(["breakfast", "lunch", "dinner", "snack", "drink"], id: \.self) { meal in
                    let rows = logs.filter { $0.meal == meal }
                    if !rows.isEmpty {
                        Section(meal.capitalized) {
                            ForEach(rows) { log in LabeledContent(log.name, value: "\(Int(log.calories)) cal") }
                                .onDelete { offsets in
                                    let doomed = offsets.map { rows[$0] }
                                    Task {
                                        for x in doomed { try? await Backend.delete("food_logs", id: x.id) }
                                        await load()
                                    }
                                }
                        }
                    }
                }
            }
            .navigationTitle("Nutrition")
            .toolbar { Button("Add", systemImage: "plus") { adding = true } }
            .sheet(isPresented: $adding, onDismiss: { Task { await load() } }) { AddFoodView(day: Day.key(date)) }
            .task(id: Day.key(date)) { await load() }
        }
    }

    @ViewBuilder
    private func meter(_ label: String, _ value: Int, _ target: Int?) -> some View {
        if let target {
            VStack(alignment: .leading) {
                LabeledContent(label, value: "\(value) / \(target)")
                ProgressView(value: Double(min(value, max(target, 1))), total: Double(max(target, 1)))
            }
        } else {
            LabeledContent(label, value: "\(value)")
        }
    }

    private func load() async { logs = (try? await Backend.food(on: Day.key(date))) ?? [] }
}

struct AddFoodView: View {
    let day: String
    @Environment(\.dismiss) var dismiss
    @State var meal = "breakfast"
    @State var name = ""
    @State var calories = 0.0
    @State var protein = 0.0
    @State var carbs = 0.0
    @State var fat = 0.0
    @State var ounces = 0.0
    @State var barcode = ""
    @State var recent: [FoodLog] = []

    var body: some View {
        NavigationStack {
            IronForm {
                Section("Look up a packaged food") {
                    TextField("Barcode number", text: $barcode).keyboardType(.numberPad)
                    AsyncButton(title: "Look up", disabled: barcode.count < 8) { try await lookUp() }
                }
                Section("What you ate or drank") {
                    Picker("Meal", selection: $meal) {
                        ForEach(["breakfast", "lunch", "dinner", "snack", "drink"], id: \.self) { Text($0.capitalized).tag($0) }
                    }
                    TextField("Name", text: $name)
                    NumberRow(label: "Calories", value: $calories)
                    NumberRow(label: "Protein (g)", value: $protein)
                    NumberRow(label: "Carbs (g)", value: $carbs)
                    NumberRow(label: "Fat (g)", value: $fat)
                    if meal == "drink" { NumberRow(label: "Fluid (oz)", value: $ounces) }
                    AsyncButton(title: "Save", disabled: name.isEmpty) {
                        try await Backend.insert("food_logs", [FoodLog(
                            day: day, meal: meal, name: String(name.prefix(120)), calories: calories,
                            protein_g: protein, carbs_g: carbs, fat_g: fat,
                            water_ml: meal == "drink" ? ounces * Units.mlPerOz : 0)])
                        dismiss()
                    }
                }
                if !recent.isEmpty {
                    Section("Recent") {
                        ForEach(recent) { r in
                            Button("\(r.name) · \(Int(r.calories)) cal") {
                                meal = r.meal; name = r.name; calories = r.calories
                                protein = r.protein_g; carbs = r.carbs_g; fat = r.fat_g
                                ounces = r.water_ml / Units.mlPerOz
                            }
                        }
                    }
                }
            }
            .toolbar { Button("Cancel") { dismiss() } }
            .task {
                var seen = Set<String>()
                recent = ((try? await Backend.recentFood()) ?? []).filter { seen.insert($0.name).inserted }
            }
        }
    }

    /// Open Food Facts: free, community-maintained. Values are per 100 g.
    private func lookUp() async throws {
        struct Response: Decodable {
            struct Product: Decodable {
                struct Nutrients: Decodable {
                    let kcal: Double?, protein: Double?, carbs: Double?, fat: Double?
                    enum CodingKeys: String, CodingKey {
                        case kcal = "energy-kcal_100g", protein = "proteins_100g"
                        case carbs = "carbohydrates_100g", fat = "fat_100g"
                    }
                }
                let product_name: String?
                let nutriments: Nutrients?
            }
            let product: Product?
        }
        let code = barcode.filter(\.isNumber)
        guard let url = URL(string: "https://world.openfoodfacts.org/api/v2/product/\(code).json?fields=product_name,nutriments") else { return }
        var request = URLRequest(url: url)
        request.setValue("ForgeGains/1.0 (iOS)", forHTTPHeaderField: "User-Agent")
        let (data, _) = try await URLSession.shared.data(for: request)
        guard let product = try JSONDecoder().decode(Response.self, from: data).product else {
            throw NSError(domain: "Forge Gainz", code: 404, userInfo: [NSLocalizedDescriptionKey: "Product not found. Enter it by hand."])
        }
        name = "\(product.product_name ?? "Food") (100 g)"
        calories = product.nutriments?.kcal ?? 0
        protein = product.nutriments?.protein ?? 0
        carbs = product.nutriments?.carbs ?? 0
        fat = product.nutriments?.fat ?? 0
    }
}
