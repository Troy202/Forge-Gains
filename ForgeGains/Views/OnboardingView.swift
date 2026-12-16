import SwiftUI

struct OnboardingView: View {
    @EnvironmentObject var auth: AuthStore
    @Environment(\.dismiss) var dismiss
    var editing: Profile? = nil

    @State var name = ""
    @State var birthYear = 2000
    @State var sex = "unspecified"
    @State var feet = 5
    @State var inches = 8
    @State var weight = 170.0
    @State var goalWeight = 170.0
    @State var goal = "fitness"
    @State var reason = ""
    @State var experience = "beginner"
    @State var days = 3
    @State var equipment = "gym"
    @State var split = "auto"

    private var thisYear: Int { Day.calendar.component(.year, from: Date()) }
    private var teen: Bool { Age.isTeen(birthYear) }
    private var heightCm: Double { Double(feet * 12 + inches) * 2.54 }

    private var problem: String? {
        if name.trimmingCharacters(in: .whitespaces).isEmpty || name.count > 60 { return "Enter your name." }
        if !Age.canHaveAccount(birthYear) { return "You're too young for an account." }
        if !(66...770).contains(weight) || (!teen && !(66...770).contains(goalWeight)) { return "Enter weights between 66 and 770 lb." }
        if !teen && PlanGenerator.bmi(weightKg: Units.kg(goalWeight), heightCm: heightCm) < 18.5 {
            return "That goal weight is below a healthy range for your height. Choose a higher goal, or talk with a doctor."
        }
        if !teen && goal == "lose" && goalWeight >= weight { return "To lose weight, set a goal below your current weight." }
        if reason.count > 500 { return "Keep your reason under 500 characters." }
        return nil
    }

    var body: some View {
        NavigationStack {
            IronForm {
                Section("About you") {
                    TextField("Name", text: $name)
                    Picker("Birth year", selection: $birthYear) {
                        ForEach((thisYear - 90...thisYear - 14).reversed(), id: \.self) { Text(String($0)).tag($0) }
                    }
                    Picker("Sex (for calorie estimate)", selection: $sex) {
                        Text("Male").tag("male"); Text("Female").tag("female"); Text("Prefer not to say").tag("unspecified")
                    }
                    Picker("Height (feet)", selection: $feet) { ForEach(4...7, id: \.self) { Text("\($0) ft").tag($0) } }
                    Picker("Height (inches)", selection: $inches) { ForEach(0...11, id: \.self) { Text("\($0) in").tag($0) } }
                    NumberRow(label: "Weight (lb)", value: $weight)
                }
                Section("Your goal") {
                    Picker("Main goal", selection: $goal) {
                        if !teen { Text("Lose weight").tag("lose") }
                        Text("Build muscle").tag("muscle")
                        Text("Get stronger").tag("strength"); Text("General fitness").tag("fitness")
                        Text("Maintain").tag("maintain")
                    }
                    if !teen { NumberRow(label: "Goal weight (lb)", value: $goalWeight) }
                    TextField("Why do you want this app?", text: $reason, axis: .vertical)
                }
                Section("Training") {
                    Picker("Experience", selection: $experience) {
                        Text("Beginner").tag("beginner"); Text("Intermediate").tag("intermediate"); Text("Advanced").tag("advanced")
                    }
                    Stepper("\(days) days per week", value: $days, in: 2...6)
                    Picker("Workout split", selection: $split) {
                        Text("Pick for me").tag("auto"); Text("Push / Pull / Legs").tag("ppl")
                        Text("Back-Bi / Chest-Shoulder-Tri / Legs").tag("bro")
                        Text("Upper / Lower").tag("upper_lower"); Text("Full body").tag("full")
                    }
                    Picker("Equipment", selection: $equipment) {
                        Text("Full gym").tag("gym"); Text("Dumbbells").tag("dumbbells"); Text("Bodyweight").tag("bodyweight")
                    }
                }
                Section {
                    if let problem { Text(problem).foregroundStyle(.red) }
                    AsyncButton(title: editing == nil ? "Build my plan" : "Save", disabled: problem != nil) {
                        try await save()
                    }
                    if editing == nil { Button("Sign out") { Task { await auth.signOut() } } }
                } footer: {
                    Text("Calorie and training suggestions are estimates, not medical advice. Check with a doctor before starting, especially with a health condition, injury or pregnancy.")
                }
            }
            .navigationTitle(editing == nil ? "Let's set you up" : "Edit profile")
            .onAppear(perform: load)
            .onChange(of: birthYear) { if teen && goal == "lose" { goal = "fitness" } }
        }
    }

    private func load() {
        guard let p = editing else { return }
        name = p.display_name; birthYear = p.birth_year; sex = p.sex
        let total = Int((p.height_cm / 2.54).rounded()); feet = total / 12; inches = total % 12
        weight = Units.lb(p.weight_kg).rounded(); goalWeight = Units.lb(p.goal_weight_kg).rounded()
        goal = p.goal; reason = p.reason; experience = p.experience
        days = p.days_per_week; equipment = p.equipment; split = p.split_pref
    }

    private func save() async throws {
        guard let userID = auth.userID else { return }
        let p = Profile(user_id: userID, display_name: name, birth_year: birthYear, sex: sex,
                        height_cm: heightCm, weight_kg: Units.kg(weight), goal_weight_kg: Units.kg(teen ? weight : goalWeight),
                        goal: goal, reason: reason, experience: experience,
                        days_per_week: days, equipment: equipment, split_pref: split)
        try await Backend.save(p)
        auth.profile = p
        if editing == nil { auth.phase = .offerPlan } else { dismiss() }
    }
}

struct PlanOfferView: View {
    @EnvironmentObject var auth: AuthStore
    @Environment(\.dismiss) var dismiss
    var fromSettings = false

    var body: some View {
        NavigationStack {
            IronList {
                if let p = auth.profile {
                    if let t = PlanGenerator.targets(for: p) {
                    Section("Daily targets (estimates)") {
                        LabeledContent("Calories", value: "\(t.calories)")
                        LabeledContent("Protein / Carbs / Fat", value: "\(t.protein) / \(t.carbs) / \(t.fat) g")
                        LabeledContent("Water", value: "\(t.waterOz) oz")
                        if let weeks = t.weeksToGoal { LabeledContent("Rough time to goal", value: "\(weeks) weeks") }
                    }
                    }
                    ForEach(PlanGenerator.plan(for: p)) { day in
                        Section("\(PlanGenerator.dayNames[day.weekday]): \(day.title)") {
                            ForEach(Array(day.items.enumerated()), id: \.offset) { _, item in
                                if let ex = ExerciseLibrary.find(item.exerciseID) {
                                    NavigationLink {
                                        ExerciseDetailView(exercise: ex)
                                    } label: {
                                        LabeledContent(ex.name, value: targetText(sets: item.sets, reps: item.reps, seconds: item.seconds))
                                    }
                                }
                            }
                        }
                    }
                    Section {
                        AsyncButton(title: "Use this plan (next 4 weeks)") {
                            try await Backend.accept(PlanGenerator.plan(for: p))
                            finish()
                        }
                        Button("No thanks, I'll build my own", role: .destructive) { finish() }
                    }
                }
            }
            .navigationTitle("Your plan")
        }
    }

    private func finish() {
        if fromSettings { dismiss() } else { auth.phase = .ready }
    }
}
