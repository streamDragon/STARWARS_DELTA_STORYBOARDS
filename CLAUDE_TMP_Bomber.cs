using System; using System.IO; using System.Linq; using System.Text; using MY_Varia; using Unity.Mathematics; using Unity.Netcode; using UnityEditor; using UnityEngine; using UnityEngine.Splines;
[InitializeOnLoad] static class CLAUDE_TMP_Bomber
{
    static readonly StringBuilder L = new();
    const string G = "Assets/_Game/", ART = G + "MY_Core/MY_Art/MY_BOMBER/", BOMB = G + "MY_Prefabs/MyShot/Singular/B_BomberBomb.prefab", MLB = G + "MY_Prefabs/My_Preset_Origin/ML_Origin/MLB_BomberBombs.prefab",
        SHIP = G + "MY_Prefabs/EnemyPrefabs/ENEMY_SHIPS/MY_BOMBER_enemy.prefab", PATHP = G + "MY_Splines/06_Special_Paths/SP_RTL_BomberTwoPasses_HighToLow_01.prefab";
    static CLAUDE_TMP_Bomber() { if (!SessionState.GetBool("CLAUDE_BOMBER2", false)) EditorApplication.update += Tick; }
    static void Tick()
    {
        if (EditorApplication.isCompiling || EditorApplication.isUpdating || EditorApplication.isPlayingOrWillChangePlaymode) return;
        EditorApplication.update -= Tick; SessionState.SetBool("CLAUDE_BOMBER2", true);
        try { Run(); L.AppendLine("OK"); } catch (Exception e) { L.AppendLine("FAIL " + e); }
        File.WriteAllText(Path.Combine(Path.GetTempPath(), "claude_bomber.txt"), L.ToString());
    }
    static void Import(string p, float ppu, float px = .5f, float py = .5f)
    {
        AssetDatabase.ImportAsset(p); var i = (TextureImporter)AssetImporter.GetAtPath(p);
        i.textureType = TextureImporterType.Sprite; i.spriteImportMode = SpriteImportMode.Single; i.spritePixelsPerUnit = ppu; i.alphaIsTransparency = true; i.mipmapEnabled = false; i.maxTextureSize = 4096; var ts = new TextureImporterSettings(); i.ReadTextureSettings(ts); ts.spriteAlignment = (int)SpriteAlignment.Custom; ts.spritePivot = new Vector2(px, py); i.SetTextureSettings(ts); i.textureCompression = TextureImporterCompression.CompressedHQ; i.SaveAndReimport();
    }
    static void Copy(string a, string b) { if (AssetDatabase.LoadMainAssetAtPath(b) == null && !AssetDatabase.CopyAsset(a, b)) throw new Exception("copy " + b); }
    static void Run()
    {
        Import(ART + "MY_BOMBER_SHIP.png", 88f); Import(ART + "MY_BOMBER_BOMB.png", 95f);
        Import(ART + "MY_BOMBER_JAW.png", 88f, 0.91366f, 0.72330f); Import(ART + "MY_BOMBER_SAW.png", 88f, 0.50000f, 0.50000f); Import(ART + "MY_BOMBER_DOOR.png", 88f, 0.03271f, 0.88710f); Import(ART + "MY_BOMBER_TURRET.png", 88f, 0.76948f, 0.36047f); Import(ART + "MY_BOMBER_FLAME.png", 88f, 0.00000f, 0.50000f);
        var shipS = AssetDatabase.LoadAssetAtPath<Sprite>(ART + "MY_BOMBER_SHIP.png"); var bombS = AssetDatabase.LoadAssetAtPath<Sprite>(ART + "MY_BOMBER_BOMB.png");
        if (shipS == null || bombS == null) throw new Exception("sprites");
        // bomb
        Copy(G + "MY_Prefabs/MyShot/Singular/B_Gravitational.prefab", BOMB);
        var r = PrefabUtility.LoadPrefabContents(BOMB); r.name = "B_BomberBomb";
        var old = r.GetComponent<MY_ShotGravitational>(); 
        if (!(old is MY_ShotBomb)) { string j = EditorJsonUtility.ToJson(old); UnityEngine.Object.DestroyImmediate(old); var nb = r.AddComponent<MY_ShotBomb>(); L.AppendLine("old " + j.Substring(0, Math.Min(600, j.Length))); }
        var b = r.GetComponent<MY_ShotBomb>(); b.DamagePerHit = 4; b.GravityScale = 1; b.InheritStartRotation = true; b.MyExplosion = "MY_VFX_Explosion_Complex_MissileImpact"; b.CollisionList = new[] { "Enemy", "Obstacle" };
        b.GroundLayers = LayerMask.GetMask("Default", "Terrain"); b.GroundExplosion = AssetDatabase.LoadAssetAtPath<GameObject>(G + "MY_Prefabs/VFX/MY_EXPLOSIONS/Complex/MY_VFX_Explosion_Complex_MissileImpact.prefab"); b.GroundExplosionScale = 2f;
        r.GetComponent<MY_DamagerBody>().DamagePerHit = 4;
        var sr = r.GetComponent<SpriteRenderer>(); sr.sprite = bombS; sr.color = Color.white; sr.drawMode = SpriteDrawMode.Simple; r.GetComponent<CircleCollider2D>().radius = .55f; r.GetComponent<CircleCollider2D>().offset = Vector2.zero;
        foreach (Transform c in r.transform.Cast<Transform>().ToArray()) { L.AppendLine("bomb child " + c.name + " " + string.Join(",", c.GetComponentsInChildren<Component>(true).Select(x => x.GetType().Name))); if (c.GetComponent<TrailRenderer>() == null) UnityEngine.Object.DestroyImmediate(c.gameObject); }
        L.AppendLine("bomb comps " + string.Join(",", r.GetComponents<Component>().Select(x => x.GetType().Name)));
        PrefabUtility.SaveAsPrefabAsset(r, BOMB); PrefabUtility.UnloadPrefabContents(r); var bombP = AssetDatabase.LoadAssetAtPath<GameObject>(BOMB);
        // launcher
        Copy(G + "MY_Prefabs/My_Preset_Origin/ML_Origin/MLB_bombs_gravit.prefab", MLB); r = PrefabUtility.LoadPrefabContents(MLB); r.name = "MLB_BomberBombs";
        var pat = r.GetComponentInChildren<MY_SpreadPattern>(true); pat.autoCenter = false; pat.CenterRotation = 270f; pat.EmitterAmount = 1; pat.SpreadDegrees = 0; pat.AutoCompRadius = false; pat.SpreadRadius = 0;
        var so = new SerializedObject(pat); so.FindProperty("powerUp_missile_picture").objectReferenceValue = bombS; so.ApplyModifiedPropertiesWithoutUndo();
        int n = 0; foreach (var f in r.GetComponentsInChildren<MY_FireBullet>(true)) { f.Shot = bombP; f.ShotSpeed = 1.5f; f.ShotRate = 28; f.PauseRate = 95; f.PauseLength = 55; n++; }
        L.AppendLine("launchers " + n); PrefabUtility.SaveAsPrefabAsset(r, MLB); PrefabUtility.UnloadPrefabContents(r); var mlbP = AssetDatabase.LoadAssetAtPath<GameObject>(MLB);
        L.AppendLine("mlb valid " + WaveDefinition.IsValidMissileLauncherPrefab(mlbP));
        // route
        Copy(G + "MY_Splines/01_Straights_And_Gentle_Waves/SP_RTL_GentleWave_MidToMid_F5S0_01.prefab", PATHP); r = PrefabUtility.LoadPrefabContents(PATHP); r.name = Path.GetFileNameWithoutExtension(PATHP);
        var P = new[] { (38f, 42f), (24, 24), (8, 15), (-14, 14), (-34, 24), (-46, 44), (-20, 56), (20, 58), (44, 48), (34, 26), (16, 9), (-6, 6), (-28, 12), (-50, 34) };
        var sp = new Spline(); foreach (var (x, y) in P) sp.Add(new BezierKnot(new float3(x, y, 0)), TangentMode.AutoSmooth); r.GetComponent<SplineContainer>().Spline = sp;
        L.AppendLine("route length " + sp.GetLength()); PrefabUtility.SaveAsPrefabAsset(r, PATHP); PrefabUtility.UnloadPrefabContents(r);
        // ship
        Copy(G + "MY_Prefabs/EnemyPrefabs/ENEMY_SHIPS/FIRE_BIRD_enemy.prefab", SHIP); r = PrefabUtility.LoadPrefabContents(SHIP); r.name = "MY_BOMBER_enemy"; r.transform.localPosition = Vector3.zero;
        foreach (var a in r.GetComponents<Animator>()) UnityEngine.Object.DestroyImmediate(a);
        sr = r.GetComponent<SpriteRenderer>(); sr.sprite = shipS; sr.color = Color.white; sr.drawMode = SpriteDrawMode.Simple;
        var pc = r.GetComponent<PolygonCollider2D>(); pc.pathCount = 1; Vector2 U(float x, float y) => new Vector2((x - 1120.0f) / 88f, (452.0f - y) / 88f); pc.offset = Vector2.zero;
        pc.SetPath(0, new[] { U(20, 532), U(240, 448), U(430, 388), U(560, 335), U(900, 302), U(1430, 250), U(1600, 140), U(1640, 290), U(1900, 205), U(2225, 40), U(1900, 330), U(2060, 370), U(2060, 585), U(1890, 590), U(1700, 625), U(1560, 730), U(1200, 820), U(1180, 650), U(800, 650), U(640, 650), U(300, 690), U(110, 640), U(130, 560) });
        foreach (Transform c in r.transform.Cast<Transform>().ToArray()) if (c.name.StartsWith("PART_")) UnityEngine.Object.DestroyImmediate(c.gameObject);
        Transform Part(string id, string art, float ax, float ay, int order, float scx = 1, float scy = 1) { var g = new GameObject("PART_" + id); g.layer = r.layer; g.transform.SetParent(r.transform, false); g.transform.localPosition = U(ax, ay); g.transform.localScale = new Vector3(scx, scy, 1); var q = g.AddComponent<SpriteRenderer>(); q.sprite = AssetDatabase.LoadAssetAtPath<Sprite>(ART + "MY_BOMBER_" + art + ".png"); if (q.sprite == null) throw new Exception(art); q.sharedMaterial = sr.sharedMaterial; q.sortingLayerID = sr.sortingLayerID; q.sortingOrder = sr.sortingOrder + order; return g.transform; }
        var f1 = Part("FLAME_TOP", "FLAME", 2056, 420, -2, 1f, .9f); var f2 = Part("FLAME_BOTTOM", "FLAME", 2056, 530, -2, .8f, .72f);
        var an = r.GetComponent<MY_BomberAnimation>(); if (an == null) an = r.AddComponent<MY_BomberAnimation>(); var ans = new SerializedObject(an);
        ans.FindProperty("jaw").objectReferenceValue = Part("JAW", "JAW", 672, 566, -1); ans.FindProperty("saw").objectReferenceValue = Part("SAW", "SAW", 1390, 480, 1);
        ans.FindProperty("leftDoor").objectReferenceValue = Part("DOOR_LEFT", "DOOR", 836, 644, 2); ans.FindProperty("rightDoor").objectReferenceValue = Part("DOOR_RIGHT", "DOOR", 1236, 644, 2, -1); ans.FindProperty("turret").objectReferenceValue = Part("TURRET", "TURRET", 560, 338, 2);
        var fl = ans.FindProperty("flames"); fl.arraySize = 2; fl.GetArrayElementAtIndex(0).objectReferenceValue = f1; fl.GetArrayElementAtIndex(1).objectReferenceValue = f2; ans.ApplyModifiedPropertiesWithoutUndo();
        var hp = r.GetComponent<MY_ShotCollisionDamage>(); var hs = new SerializedObject(hp); foreach (var k in new[] { "HP", "max_HP" }) { var q = hs.FindProperty(k); if (q == null) L.AppendLine("no " + k); else if (q.propertyType == SerializedPropertyType.Float) q.floatValue = 60; else q.intValue = 60; }
        hs.FindProperty("FinalExplodeFactor").floatValue = 4f; hs.ApplyModifiedPropertiesWithoutUndo();
        var ds = new SerializedObject(r.GetComponent<Enemy_data_info>()); ds.FindProperty("pnts").intValue = 300; ds.ApplyModifiedPropertiesWithoutUndo();
        var gun = r.transform.Find("Gun"); if (gun == null) { gun = new GameObject("Gun").transform; gun.gameObject.layer = r.layer; gun.SetParent(r.transform, false); } gun.localPosition = U(1036, 690);
        var bay = r.GetComponent<MY_BomberBay>(); if (bay == null) bay = r.AddComponent<MY_BomberBay>(); var bs = new SerializedObject(bay); bs.FindProperty("bombLauncher").objectReferenceValue = mlbP; bs.ApplyModifiedPropertiesWithoutUndo();
        r.GetComponent<SplineAnimate>().Container = null;
        PrefabUtility.SaveAsPrefabAsset(r, SHIP); PrefabUtility.UnloadPrefabContents(r); var shipP = AssetDatabase.LoadAssetAtPath<GameObject>(SHIP);
        // bank and network list
        var list = AssetDatabase.LoadAssetAtPath<NetworkPrefabsList>(G + "MY_Core/MY_Managers/NetworkPrefabs-47830.asset"); if (!list.Contains(shipP)) list.Add(new NetworkPrefab { Prefab = shipP }); EditorUtility.SetDirty(list);
        var bank = AssetDatabase.LoadAssetAtPath<GameObject>(G + "MY_Core/MY_Managers/NetworkObjectPool_BANK.prefab"); bool done = false;
        foreach (var m in bank.GetComponentsInChildren<MonoBehaviour>(true)) { var ms = new SerializedObject(m); var arr = ms.FindProperty("EnemiesPooledPrefabsList"); if (arr == null) continue; bool has = false; for (int i = 0; i < arr.arraySize; i++) has |= arr.GetArrayElementAtIndex(i).FindPropertyRelative("Prefab").objectReferenceValue == shipP;
            if (!has) { arr.InsertArrayElementAtIndex(arr.arraySize); var e = arr.GetArrayElementAtIndex(arr.arraySize - 1); e.FindPropertyRelative("Prefab").objectReferenceValue = shipP; e.FindPropertyRelative("PrewarmCount").intValue = 2; ms.ApplyModifiedPropertiesWithoutUndo(); EditorUtility.SetDirty(m); PrefabUtility.SavePrefabAsset(bank); } done = true; L.AppendLine("bank entries " + arr.arraySize); }
        if (!done) throw new Exception("bank list not found");
        foreach (var o in new UnityEngine.Object[] { list }) AssetDatabase.SaveAssetIfDirty(o);
        var no = new SerializedObject(shipP.GetComponent<NetworkObject>()).FindProperty("GlobalObjectIdHash"); L.AppendLine("hash " + no.longValue + " duplicates " + list.PrefabList.Count(x => x.Prefab != null && x.Prefab != shipP && new SerializedObject(x.Prefab.GetComponent<NetworkObject>()).FindProperty("GlobalObjectIdHash").longValue == no.longValue));
        // picture
        var pv = new PreviewRenderUtility(); try { var go = pv.InstantiatePrefabInScene(shipP); var ab = go.transform.Find("PART_DOOR_LEFT"); ab.localRotation = Quaternion.Euler(0, 0, -112); go.transform.Find("PART_DOOR_RIGHT").localRotation = Quaternion.Euler(0, 0, 112); go.transform.Find("PART_JAW").localRotation = Quaternion.Euler(0, 0, 9); go.transform.position = Vector3.zero;
            var bg = pv.InstantiatePrefabInScene(bombP); bg.transform.SetPositionAndRotation(new Vector3(-3, -7, 0), Quaternion.Euler(0, 0, -90));
            pv.camera.orthographic = true; pv.camera.orthographicSize = 9; pv.camera.transform.position = new Vector3(0, -1, -10); pv.camera.nearClipPlane = .1f; pv.camera.farClipPlane = 50; pv.camera.clearFlags = CameraClearFlags.SolidColor; pv.camera.backgroundColor = new Color(.58f, .8f, .93f);
            pv.BeginStaticPreview(new Rect(0, 0, 1200, 640)); pv.Render(true); var pic = pv.EndStaticPreview(); File.WriteAllBytes(Path.Combine(Path.GetTempPath(), "claude_bomber.png"), pic.EncodeToPNG()); } finally { pv.Cleanup(); } L.AppendLine("ship comps " + string.Join(",", shipP.GetComponents<Component>().Select(x => x == null ? "MISSING" : x.GetType().Name)) + " size " + shipS.bounds.size);
    }
}
